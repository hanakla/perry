//! Temporal Dead Zone for module-level class declarations (#15750), and for a
//! `let` or `const` whose initializer is a class expression.
//!
//! A class declaration's binding is uninitialized until the declaration runs.
//! Perry registers classes statically and reads them by id, so lowering
//! brackets each top-level declaration's own evaluation statements (parent
//! registration, computed names, static fields and blocks) between a start
//! marker ([`start`]) and a binding, `__perry_class_binding_<C>`, set to `true`
//! after them ([`marker`]), as Node initializes the outer binding once the
//! static elements finish. A read of the class that can run before the binding
//! carries a `tdz_check` of it, except in the bracketed statements and the
//! class body, which read the inner binding. Decorators run after the binding.
//! A `let` or `const` that holds a class expression gets the same markers around
//! its declarator: a read of the binding is `module_tdz`'s, but `new C()` and
//! an access to a static field name the class.
//! A class nested in a function reads its superclass where the function
//! evaluates it: a `ClassExprFresh` or the `new` of a class expression stands
//! there, or, for a definition that runs once and leaves no expression, a
//! [`heritage`] marker.
//! Markers no check names are removed ([`strip_unused_markers`]), so a module
//! with no such read keeps exactly the HIR it had.
//!
//! Which reads carry a check:
//! - in the defining module ([`apply_local`]), the `module_tdz` reach rule:
//!   top-level code before the marker, and function and class bodies whose
//!   reach position is at or before it, except the class's own body. Exported
//!   functions reach from the start only when the module is in an import cycle.
//!   A read through a self-import checks the marker wherever it runs, the
//!   class's own body included, and still reads the namespace
//!   ([`guard_own_classes`]);
//! - in an importer in the same import cycle ([`guard_imported`]), every read of
//!   the imported class, by name or as a namespace member. The exporter exports
//!   the binding ([`export_binding`]); its getter throws in the dead zone, and
//!   the importer reads it before the access.

use std::cell::RefCell;
use std::collections::{HashMap, HashSet};

use crate::collection_walk::each_list;
use crate::destructuring::var_decl::class_expr_value_key;
use crate::ir::*;
use crate::tdz_check;
use crate::types::{LocalId, Type};
use crate::walker::walk_expr_children_mut;

use super::module_tdz::{ModuleTdzFacts, function_positions};

/// Prefix of the binding that marks a class declaration's position.
pub const CLASS_BINDING_PREFIX: &str = "__perry_class_binding_";

/// Prefix of the statement that starts a class declaration's evaluation.
const CLASS_START_PREFIX: &str = "__perry_class_start_";

/// Prefix of the statement a nested class reads its superclass at. The space
/// keeps it apart from every name a program can declare.
const CLASS_HERITAGE_PREFIX: &str = "class heritage ";

/// The marker binding's name for class `class`.
pub fn binding_name(class: &str) -> String {
    format!("{CLASS_BINDING_PREFIX}{class}")
}

/// The class a marker binding stands for, which is the name a dead-zone
/// ReferenceError reports.
pub fn class_of_binding(name: &str) -> Option<&str> {
    name.strip_prefix(CLASS_BINDING_PREFIX)
}

/// The statement that starts class `class`'s own evaluation statements. It holds
/// the source range of the class: its offset, and the end as its value.
pub(crate) fn start(id: LocalId, class: &str, span: swc_common::Span) -> Stmt {
    Stmt::Let {
        lexical: true,
        byte_offset: span.lo.0,
        id,
        name: format!("{CLASS_START_PREFIX}{class}"),
        ty: Type::Number,
        mutable: false,
        init: Some(Expr::Integer(i64::from(span.hi.0))),
    }
}

/// The statement that initializes class `class`'s outer binding.
pub(crate) fn marker(id: LocalId, class: &str, byte_offset: u32) -> Stmt {
    Stmt::Let {
        lexical: true,
        byte_offset,
        id,
        name: binding_name(class),
        ty: Type::Boolean,
        mutable: false,
        init: Some(Expr::Bool(true)),
    }
}

/// The statement that stands where a nested class declaration evaluates its
/// superclass `parent`, which lowering resolved to a class by name.
pub(crate) fn heritage(id: LocalId, parent: &str, byte_offset: u32) -> Stmt {
    Stmt::Let {
        lexical: true,
        byte_offset,
        id,
        name: format!("{CLASS_HERITAGE_PREFIX}{parent}"),
        ty: Type::Boolean,
        mutable: false,
        init: Some(Expr::Bool(true)),
    }
}

/// The superclass a [`heritage`] marker stands for.
fn heritage_parent(stmt: &Stmt) -> Option<&str> {
    match stmt {
        Stmt::Let { name, .. } => name.strip_prefix(CLASS_HERITAGE_PREFIX),
        _ => None,
    }
}

/// Nested class -> the superclass its definition reads by name alone: no
/// expression of the class holds that read.
fn named_parents(module: &Module) -> HashMap<String, String> {
    module
        .classes
        .iter()
        .filter(|class| {
            class.is_nested && class.extends_expr.is_none() && class.native_extends.is_none()
        })
        .filter_map(|class| Some((class.name.clone(), class.extends_name.clone()?)))
        .collect()
}

/// The classes of a module with their source ranges, `(start, end, name)`. Code
/// that is written in the range of a class sees its inner binding, which is
/// initialized while the static elements run.
struct Written(Vec<(u32, u32, String)>);

impl Written {
    fn of(module: &Module) -> Self {
        let ranges = module.init.iter().filter_map(|stmt| match stmt {
            Stmt::Let {
                name,
                byte_offset,
                init: Some(Expr::Integer(end)),
                ..
            } => {
                let class = name.strip_prefix(CLASS_START_PREFIX)?;
                Some((*byte_offset, *end as u32, class.to_string()))
            }
            _ => None,
        });
        Written(ranges.collect())
    }

    /// The classes around the code at source offset `at` (0: no source).
    fn around(&self, at: u32) -> Vec<String> {
        let inside =
            |(start, end, _): &&(u32, u32, String)| at != 0 && (*start..*end).contains(&at);
        self.0
            .iter()
            .filter(inside)
            .map(|(.., class)| class.clone())
            .collect()
    }

    /// The classes whose inner bindings the body of `class` sees.
    fn around_class(&self, class: &Class) -> Vec<String> {
        let accessors = class.getters.iter().chain(&class.setters).map(|(_, f)| f);
        let functions = class.constructor.iter().chain(&class.methods);
        let functions = functions.chain(&class.static_methods).chain(accessors);
        let computed = class.computed_members.iter().map(|m| &m.function);
        let fields = class.fields.iter().chain(&class.static_fields);
        let heritage = class.extends_expr.iter().filter_map(|e| e.byte_offset());
        let at = functions
            .chain(computed)
            .map(|f| f.byte_offset)
            .chain(fields.map(|f| f.byte_offset))
            .chain(heritage)
            .find(|at| *at != 0);
        let mut classes = self.around(at.unwrap_or(0));
        if !classes.contains(&class.name) {
            classes.push(class.name.clone());
        }
        classes
    }
}

/// `(init index, binding id, class name)` of every marker in `module`.
fn markers(module: &Module) -> Vec<(usize, LocalId, String)> {
    module
        .init
        .iter()
        .enumerate()
        .filter_map(|(index, stmt)| match stmt {
            Stmt::Let { id, name, .. } => {
                class_of_binding(name).map(|class| (index, *id, class.to_string()))
            }
            _ => None,
        })
        .collect()
}

/// The name a dead-zone ReferenceError reports for class `class`: the binding
/// that `declaration`, the statements between its markers, declares for a class
/// expression, else the class's own.
fn reported_name(declaration: &[Stmt], class: &str) -> String {
    declaration
        .iter()
        .find_map(|stmt| match stmt {
            Stmt::Let {
                name,
                init: Some(init),
                ..
            } if class_expr_value_key(init) == Some(class) => Some(name.as_str()),
            _ => None,
        })
        .unwrap_or(class)
        .to_string()
}

/// Class name -> init index of its start marker.
pub(super) fn starts(module: &Module) -> HashMap<String, usize> {
    module
        .init
        .iter()
        .enumerate()
        .filter_map(|(index, stmt)| match stmt {
            Stmt::Let { name, .. } => name
                .strip_prefix(CLASS_START_PREFIX)
                .map(|class| (class.to_string(), index)),
            _ => None,
        })
        .collect()
}

/// Keeps each class's `decl_stmt` on its statement when one is inserted at
/// (`delta == 1`) or removed from (`delta == -1`) init index `at`.
pub(super) fn shift_decl_stmts(module: &mut Module, at: usize, delta: i64) {
    for class in &mut module.classes {
        if let Some(stmt) = class.decl_stmt.as_mut() {
            if (*stmt as usize) > at || (delta > 0 && *stmt as usize == at) {
                *stmt = (*stmt as i64 + delta) as u32;
            }
        }
    }
}

/// Checks the reads in `module` of its own classes that can run before their
/// declaration. `in_cycle`: an importer of `module` can run before its body.
/// Lowering ends with this for the module alone, while each body is where it was
/// written: the inliner copies a check with its access, and an `await` in the
/// access runs after it. The driver adds the checks of an import cycle, which
/// only the whole program shows, to the accesses that have none.
pub fn apply_local(module: &mut Module, in_cycle: bool) {
    if module.is_commonjs_wrap() {
        return;
    }
    let marks = markers(module);
    let Some(last) = marks.iter().map(|(index, ..)| *index).max() else {
        return;
    };
    let positions: HashMap<String, usize> = marks
        .iter()
        .map(|(index, _, class)| (class.clone(), *index))
        .collect();
    let starts = starts(module);
    let decl: HashMap<String, (usize, LocalId, String)> = marks
        .iter()
        .map(|(index, id, class)| {
            let start = starts.get(class).copied().unwrap_or(*index);
            let name = reported_name(&module.init[start..*index], class);
            (class.clone(), (*index, *id, name))
        })
        .collect();
    let no_lexical = HashSet::new();
    let reach = function_positions(
        module,
        &ModuleTdzFacts {
            lexical_ids: &no_lexical,
            class_positions: &positions,
            exports_may_run_early: in_cycle,
            nested_vars: &[],
        },
    );
    let own_statements: Vec<(usize, usize, String)> = starts
        .into_iter()
        .filter_map(|(class, start)| Some((start, positions.get(&class).copied()?, class)))
        .collect();
    let parents = named_parents(module);
    let written = Written::of(module);
    let guard = |threshold: usize, own: Vec<String>| Local {
        decl: &decl,
        parents: &parents,
        threshold,
        own,
    };
    for (index, stmt) in module.init.iter_mut().enumerate() {
        if index >= last {
            break;
        }
        let own = own_statements
            .iter()
            .find(|(start, end, _)| (*start..*end).contains(&index))
            .map(|(.., class)| class.clone())
            .into_iter()
            .collect();
        rw_stmt(stmt, &guard(index + 1, own));
    }
    for function in &mut module.functions {
        if let Some(&position) = reach.get(&function.id) {
            if position <= last {
                rw_function(
                    function,
                    &guard(position, written.around(function.byte_offset)),
                );
            }
        }
    }
    for class in &mut module.classes {
        let position = positions.get(&class.name).copied().unwrap_or(0);
        if position <= last {
            let own = written.around_class(class);
            rw_class(class, &guard(position, own));
        }
    }
}

/// Exports class `class`'s marker binding, so an importer in the same import
/// cycle can read it before the class. `None` when `class` has no marker.
/// The binding's getter throws while the declaration has not run.
pub fn export_binding(module: &mut Module, class: &str) -> Option<String> {
    let (index, id, _) = markers(module).into_iter().find(|(.., c)| c == class)?;
    let name = binding_name(class);
    let exported = module
        .exports
        .iter()
        .any(|export| matches!(export, Export::Named { local, .. } if *local == name));
    if !exported {
        module.exports.push(Export::Named {
            local: name.clone(),
            exported: name.clone(),
        });
        // An exported value binding: importers read it through its getter.
        module.exported_objects.push(name.clone());
        // Names the binding in a check, so its global starts in the dead zone
        // and its getter checks it. A no-op where it stands.
        module
            .init
            .insert(index + 1, Stmt::Expr(tdz_check::check(id, class, 0)));
        shift_decl_stmts(module, index + 1, 1);
    }
    Some(name)
}

/// A read of an imported class in an importer in the exporter's import cycle.
#[derive(Debug, Clone)]
pub enum ImportedClassRead {
    /// The class's import binding (`import { C }`, `import C from`).
    Binding(String),
    /// A member of the exporter's namespace (`import * as ns`; `ns.C`).
    Namespace { namespace: String, member: String },
}

/// Guards each read in `module` that `reads` names with a read of the
/// exporter's marker binding, imported as `binding_local`.
pub fn guard_imported(module: &mut Module, reads: &[(ImportedClassRead, String)]) {
    if reads.is_empty() {
        return;
    }
    let temps = namespace_temps(module, reads);
    let parents = named_parents(module);
    rw_module(
        module,
        &Imported {
            reads,
            temps: &temps,
            parents: &parents,
            own: None,
        },
    );
}

/// Guards each read in `module` of its own class through a self-import,
/// `(read, class)`, with a check of the class's marker.
pub fn guard_own_classes(module: &mut Module, reads: &[(ImportedClassRead, String)]) {
    if reads.is_empty() {
        return;
    }
    let temps = namespace_temps(module, reads);
    let parents = named_parents(module);
    let ids: HashMap<String, LocalId> = markers(module)
        .into_iter()
        .map(|(_, id, class)| (class, id))
        .collect();
    rw_module(
        module,
        &Imported {
            reads,
            temps: &temps,
            parents: &parents,
            own: Some(&ids),
        },
    );
}

fn rw_module(module: &mut Module, g: &dyn Guard) {
    for stmt in &mut module.init {
        rw_stmt(stmt, g);
    }
    for function in &mut module.functions {
        rw_function(function, g);
    }
    for class in &mut module.classes {
        rw_class(class, g);
    }
}

/// The temporaries an optional chain (`ns?.C`) binds a namespace `reads`
/// names to, and the namespace.
fn namespace_temps(
    module: &mut Module,
    reads: &[(ImportedClassRead, String)],
) -> HashMap<LocalId, String> {
    let namespaces: HashSet<&str> = reads
        .iter()
        .filter_map(|(read, _)| match read {
            ImportedClassRead::Namespace { namespace, .. } => Some(namespace.as_str()),
            ImportedClassRead::Binding(_) => None,
        })
        .collect();
    let found = NamespaceTemps {
        namespaces,
        found: RefCell::new(HashMap::new()),
    };
    rw_module(module, &found);
    found.found.into_inner()
}

/// Removes every start marker, every binding no check names and every
/// superclass marker that no check took the place of.
pub fn strip_unused_markers(module: &mut Module) {
    if module
        .classes
        .iter()
        .any(|class| class.is_nested && class.extends_name.is_some())
    {
        each_list(module, &mut |list| {
            list.retain(|stmt| heritage_parent(stmt).is_none());
        });
    }
    let checked = tdz_check::checked_ids(module);
    let exported: HashSet<String> = module
        .exports
        .iter()
        .filter_map(|export| match export {
            Export::Named { local, .. } => Some(local.clone()),
            _ => None,
        })
        .collect();
    let removed: Vec<usize> = module
        .init
        .iter()
        .enumerate()
        .filter(|(_, stmt)| match stmt {
            Stmt::Let { id, name, .. } if class_of_binding(name).is_some() => {
                !checked.contains(id) && !exported.contains(name)
            }
            Stmt::Let { name, .. } => name.starts_with(CLASS_START_PREFIX),
            _ => false,
        })
        .map(|(index, _)| index)
        .collect();
    for &index in removed.iter().rev() {
        module.init.remove(index);
        shift_decl_stmts(module, index, -1);
    }
}

// ─── Rewrite ────────────────────────────────────────────────────────────────

trait Guard {
    /// The check an access `expr` takes, when `expr` reads a guarded class.
    fn check_for(&self, expr: &Expr) -> Option<Expr>;
}

/// Records the optional-chain temporaries bound to a namespace; rewrites nothing.
struct NamespaceTemps<'a> {
    namespaces: HashSet<&'a str>,
    found: RefCell<HashMap<LocalId, String>>,
}

impl Guard for NamespaceTemps<'_> {
    fn check_for(&self, expr: &Expr) -> Option<Expr> {
        if let Expr::ScopedTemp { id, value, .. } = expr {
            if let Expr::ExternFuncRef { name, .. } = value.as_ref() {
                if self.namespaces.contains(name.as_str()) {
                    self.found.borrow_mut().insert(*id, name.clone());
                }
            }
        }
        None
    }
}

/// The superclass of class `name`, when `lower_new_non_ident` registered it for
/// the class expression it constructs.
fn parent_in_place<'a>(name: &str, parents: &'a HashMap<String, String>) -> Option<&'a str> {
    let parent = parents.get(name)?;
    name.starts_with("__anon_class_").then_some(parent)
}

/// Whether `expr` evaluates a computed member name of class `class`.
fn evaluates_name(expr: &Expr, class: &str) -> bool {
    matches!(expr, Expr::StaticFieldSet { class_name, .. }
        | Expr::RegisterClassComputedMethod { class_name, .. }
        | Expr::RegisterClassComputedAccessor { class_name, .. } if class_name == class)
}

/// The class an expression reads by name. `parents`: see [`named_parents`].
fn class_named<'a>(expr: &'a Expr, parents: &'a HashMap<String, String>) -> Option<&'a str> {
    match expr {
        // The definition reads the superclass before anything else.
        Expr::ClassExprFresh {
            template,
            evaluated_parent: None,
            ..
        } => parents.get(template).map(String::as_str),
        // So does `new (class extends C {})()`, which is one `New` or, after
        // its computed names, the last of a sequence (which has its own check
        // by now, after the names).
        Expr::New { class_name, .. } if parent_in_place(class_name, parents).is_some() => {
            parent_in_place(class_name, parents)
        }
        Expr::Sequence(parts) => {
            let (last, names) = parts.split_last()?;
            let Expr::New { class_name, .. } = tdz_check::without_checks(last) else {
                return None;
            };
            names
                .iter()
                .all(|name| evaluates_name(name, class_name))
                .then(|| parent_in_place(class_name, parents))?
        }
        Expr::ClassRef(name) | Expr::ExternFuncRef { name, .. } => Some(name),
        Expr::New { class_name, .. }
        | Expr::StaticFieldGet { class_name, .. }
        | Expr::StaticFieldSet { class_name, .. }
        | Expr::StaticMethodCall { class_name, .. } => Some(class_name),
        Expr::InstanceOf {
            ty, ty_expr: None, ..
        } => Some(ty),
        _ => None,
    }
}

struct Local<'a> {
    /// Class -> its marker's init index and id, and the name a check reports.
    decl: &'a HashMap<String, (usize, LocalId, String)>,
    parents: &'a HashMap<String, String>,
    /// A class declared at index `>= threshold` may be uninitialized here.
    threshold: usize,
    /// The classes whose own body this is: it reads their inner bindings.
    own: Vec<String>,
}

impl Guard for Local<'_> {
    fn check_for(&self, expr: &Expr) -> Option<Expr> {
        let class = class_named(expr, self.parents)?;
        if self.own.iter().any(|own| own == class) {
            return None;
        }
        let (index, id, name) = self.decl.get(class)?;
        (*index >= self.threshold).then(|| tdz_check::check(*id, name, 0))
    }
}

struct Imported<'a> {
    reads: &'a [(ImportedClassRead, String)],
    /// Optional-chain temporary -> the namespace it holds.
    temps: &'a HashMap<LocalId, String>,
    parents: &'a HashMap<String, String>,
    /// The reads name the module's own classes, by marker binding id: the
    /// guard checks the marker, and the paired string is the class.
    own: Option<&'a HashMap<String, LocalId>>,
}

impl Imported<'_> {
    /// What `reads` pairs with the read `expr`, if any.
    fn read(&self, expr: &Expr) -> Option<&String> {
        if let Some(name) = class_named(expr, self.parents) {
            self.reads.iter().find_map(|(read, binding)| match read {
                ImportedClassRead::Binding(local) if local == name => Some(binding),
                _ => None,
            })
        } else if let Expr::PropertyGet {
            object, property, ..
        } = expr
        {
            let name = match object.as_ref() {
                Expr::ExternFuncRef { name, .. } => name,
                Expr::LocalGet(id) => self.temps.get(id)?,
                _ => return None,
            };
            self.reads.iter().find_map(|(read, binding)| match read {
                ImportedClassRead::Namespace { namespace, member }
                    if namespace == name && member == property =>
                {
                    Some(binding)
                }
                _ => None,
            })
        } else {
            None
        }
    }
}

impl Guard for Imported<'_> {
    fn check_for(&self, expr: &Expr) -> Option<Expr> {
        let read = self.read(expr)?;
        if let Some(ids) = self.own {
            return Some(tdz_check::check(*ids.get(read)?, read, 0));
        }
        Some(Expr::ExternFuncRef {
            name: read.clone(),
            param_types: Vec::new(),
            return_type: Type::Any,
        })
    }
}

/// A guard this module wrote: a `tdz_check` call or a read of an imported
/// marker binding.
fn is_class_guard(expr: &Expr) -> bool {
    match expr {
        Expr::ExternFuncRef { name, .. } => name.starts_with(CLASS_BINDING_PREFIX),
        _ => tdz_check::checked_binding(expr).is_some(),
    }
}

fn rw_stmts(stmts: &mut [Stmt], g: &dyn Guard) {
    for stmt in stmts {
        rw_stmt(stmt, g);
    }
}

fn rw_stmt(stmt: &mut Stmt, g: &dyn Guard) {
    if let Some(parent) = heritage_parent(stmt) {
        if let Some(check) = g.check_for(&Expr::ClassRef(parent.to_string())) {
            *stmt = Stmt::Expr(check);
        }
        return;
    }
    match stmt {
        Stmt::Let { init, .. } => {
            if let Some(init) = init {
                rw_expr(init, g);
            }
        }
        Stmt::Expr(expr) | Stmt::Throw(expr) => rw_expr(expr, g),
        Stmt::Return(expr, _) => {
            if let Some(expr) = expr {
                rw_expr(expr, g);
            }
        }
        Stmt::If {
            condition,
            then_branch,
            else_branch,
        } => {
            rw_expr(condition, g);
            rw_stmts(then_branch, g);
            if let Some(else_branch) = else_branch {
                rw_stmts(else_branch, g);
            }
        }
        Stmt::While { condition, body } | Stmt::DoWhile { body, condition } => {
            rw_expr(condition, g);
            rw_stmts(body, g);
        }
        Stmt::For {
            init,
            condition,
            update,
            body,
        } => {
            if let Some(init) = init {
                rw_stmt(init, g);
            }
            if let Some(condition) = condition {
                rw_expr(condition, g);
            }
            if let Some(update) = update {
                rw_expr(update, g);
            }
            rw_stmts(body, g);
        }
        Stmt::Labeled { body, .. } => rw_stmt(body, g),
        Stmt::Try {
            body,
            catch,
            finally,
            ..
        } => {
            rw_stmts(body, g);
            if let Some(catch) = catch {
                rw_stmts(&mut catch.body, g);
            }
            if let Some(finally) = finally {
                rw_stmts(finally, g);
            }
        }
        Stmt::Switch {
            discriminant,
            cases,
            ..
        } => {
            rw_expr(discriminant, g);
            for case in cases {
                if let Some(test) = &mut case.test {
                    rw_expr(test, g);
                }
                rw_stmts(&mut case.body, g);
            }
        }
        Stmt::Break
        | Stmt::Continue
        | Stmt::LabeledBreak(_)
        | Stmt::LabeledContinue(_)
        | Stmt::PreallocateBoxes(_)
        | Stmt::PreallocateTdzBoxes(_)
        | Stmt::ReleaseBoxes(_) => {}
    }
}

fn rw_function(function: &mut Function, g: &dyn Guard) {
    for param in &mut function.params {
        if let Some(default) = &mut param.default {
            rw_expr(default, g);
        }
    }
    rw_stmts(&mut function.body, g);
}

fn rw_class(class: &mut Class, g: &dyn Guard) {
    for decorator in &mut class.decorators {
        for arg in &mut decorator.args {
            rw_expr(arg, g);
        }
    }
    if let Some(extends) = &mut class.extends_expr {
        rw_expr(extends, g);
    }
    if let Some(ctor) = &mut class.constructor {
        rw_function(ctor, g);
    }
    for function in class
        .methods
        .iter_mut()
        .chain(class.static_methods.iter_mut())
    {
        rw_function(function, g);
    }
    for (_, function) in class.getters.iter_mut().chain(class.setters.iter_mut()) {
        rw_function(function, g);
    }
    for member in &mut class.computed_members {
        rw_expr(&mut member.key_expr, g);
        rw_function(&mut member.function, g);
    }
    for field in class
        .fields
        .iter_mut()
        .chain(class.static_fields.iter_mut())
    {
        if let Some(key) = &mut field.key_expr {
            rw_expr(key, g);
        }
        if let Some(init) = &mut field.init {
            rw_expr(init, g);
        }
    }
}

fn rw_expr(expr: &mut Expr, g: &dyn Guard) {
    if let Expr::Closure { params, body, .. } = expr {
        for param in params.iter_mut() {
            if let Some(default) = &mut param.default {
                rw_expr(default, g);
            }
        }
        rw_stmts(body, g);
        return;
    }
    // A check's binding operand tests the slot; it is not a read.
    if tdz_check::for_each_check_value_mut(expr, &mut |value| rw_expr(value, g)) {
        return;
    }
    // An access that has its check already.
    if let Expr::Sequence(parts) = expr {
        if let [check, access] = parts.as_mut_slice() {
            let checked = tdz_check::checked_binding(check);
            let needed = g.check_for(access);
            if checked.is_some() && checked == needed.as_ref().and_then(tdz_check::checked_binding)
            {
                walk_expr_children_mut(access, &mut |child| rw_expr(child, g));
                return;
            }
        }
    }
    walk_expr_children_mut(expr, &mut |child| rw_expr(child, g));
    if let Some(check) = g.check_for(expr) {
        // The left operand runs before the class is read.
        if let (Expr::InstanceOf { expr: left, ty, .. }, Some(id)) =
            (&mut *expr, tdz_check::checked_binding(&check))
        {
            if tdz_check::checked_binding(left) == Some(id) {
                return;
            }
            if !is_pure(left) {
                let value = std::mem::replace(left.as_mut(), Expr::Undefined);
                **left = tdz_check::check_then(id, ty, value, 0);
                return;
            }
        }
        let access = std::mem::replace(expr, Expr::Undefined);
        *expr = Expr::Sequence(vec![check, access]);
    } else {
        lift(expr);
    }
}

/// `(guard, C).p` becomes `(guard, C.p)`, and likewise for a call, `new`,
/// `instanceof` or assignment to a local whose class operand carries the guard:
/// the class operand is evaluated first, and the access keeps the shape later
/// passes recognize (a static member read, a static call, a class
/// `instanceof`).
fn lift(expr: &mut Expr) {
    let operand = match expr {
        Expr::PropertyGet { object, .. } | Expr::IndexGet { object, .. } => object.as_mut(),
        Expr::Call { callee, .. }
        | Expr::CallSpread { callee, .. }
        | Expr::NewDynamic { callee, .. } => callee.as_mut(),
        Expr::LocalSet(_, value) => value.as_mut(),
        // An impure left operand runs before the guard, which stays on the class.
        Expr::InstanceOf {
            expr: left,
            ty_expr: Some(ty_expr),
            ..
        } if is_pure(left) => ty_expr.as_mut(),
        _ => return,
    };
    let Expr::Sequence(parts) = operand else {
        return;
    };
    if parts.len() != 2 || !is_class_guard(&parts[0]) {
        return;
    }
    let inner = parts.pop().expect("two parts");
    let guard = parts.pop().expect("two parts");
    *operand = inner;
    let access = std::mem::replace(expr, Expr::Undefined);
    *expr = Expr::Sequence(vec![guard, access]);
}

/// Evaluating `expr` has no effect, so it may move after a guard.
fn is_pure(expr: &Expr) -> bool {
    matches!(
        expr,
        Expr::LocalGet(_)
            | Expr::This
            | Expr::Undefined
            | Expr::Null
            | Expr::Number(_)
            | Expr::Integer(_)
            | Expr::String(_)
            | Expr::Bool(_)
            | Expr::FuncRef(_)
            | Expr::ClassRef(_)
    )
}

#[cfg(test)]
#[path = "class_tdz_tests.rs"]
mod tests;
