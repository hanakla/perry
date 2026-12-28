// perry-test: run-timeout=100
// Every kind of operand conversion, with an operand behind it that logs when it is evaluated.
// The annotations are false for most values: a type is erased and proves nothing.
let log: string[] = [];
const two = Number("2");
const later = (): string => { log.push("later"); return "L"; };
const laterN = (): number => { log.push("later"); return 3; };
let s = "x";
const loop = (f: () => void): string => { s = "x"; for (let i = 0; i < two; i++) f(); return s; };
const object = (): any => ({ valueOf() { log.push("valueOf"); return 7; }, toString() { log.push("toString"); return "o"; } });
const hinted = (): any => ({ [Symbol.toPrimitive](hint: string) { log.push(hint); return "7"; } });
const table: any = { o: "to", 7: "t7" };
let mod_number: number = 0 as any; const list_number: number[] = [0 as any]; const rec_number: { f: number } = { f: 0 as any };
let mod_string: string = 0 as any; const list_string: string[] = [0 as any]; const rec_string: { f: string } = { f: 0 as any };
let mod_boolean: boolean = 0 as any; const list_boolean: boolean[] = [0 as any]; const rec_boolean: { f: boolean } = { f: 0 as any };
let mod_any: any = 0 as any; const list_any: any[] = [0 as any]; const rec_any: { f: any } = { f: 0 as any };
function number_param_0(n: number): any { return "a" + String(n) + later() + "b"; }
function number_param_1(n: number): any { return "a" + String(n) + later(); }
function number_param_2(n: number): any { return String(n) + later(); }
function number_param_3(n: number): any { return String(n) + later() + "b"; }
function number_param_4(n: number): any { return later() + String(n) + later() + "b"; }
function number_param_5(n: number): any { return "a" + `${n}` + later() + "b"; }
function number_param_6(n: number): any { return `a${n}${later()}b`; }
function number_param_7(n: number): any { return `${n}:${later()}`; }
function number_param_8(n: number): any { return `${n}${later()}`; }
function number_param_9(n: number): any { return `${n}${n}${later()}`; }
function number_param_10(n: number): any { return `a${String(n)}${later()}`; }
function number_param_11(n: number): any { return "a" + n + later() + "b"; }
function number_param_12(n: number): any { return "a" + n + later(); }
function number_param_13(n: number): any { return n + "a" + later(); }
function number_param_14(n: number): any { return n + "a" + later() + "b"; }
function number_param_15(n: number): any { return later() + n + later(); }
function number_param_16(n: number): any { return n + n + later(); }
function number_param_17(n: number): any { return (n as any).toString() + later(); }
function number_param_18(n: number): any { return "a" + (n as any).toString() + later() + "b"; }
function number_param_19(n: number): any { return `${(n as any).toString()}${later()}`; }
function number_param_20(n: number): any { return Number(n) + later(); }
function number_param_21(n: number): any { return "a" + Number(n) + later() + "b"; }
function number_param_22(n: number): any { return `${Number(n)}${later()}`; }
function number_param_23(n: number): any { return "a" + (+n) + later() + "b"; }
function number_param_24(n: number): any { return "a" + (-n) + later(); }
function number_param_25(n: number): any { return (n * 2) + later(); }
function number_param_26(n: number): any { return "a" + n * 2 + later() + "b"; }
function number_param_27(n: number): any { return "a" + (n - 1) + later() + "b"; }
function number_param_28(n: number): any { return "a" + (n | 0) + later() + "b"; }
function number_param_29(n: number): any { return "a" + n ** 2 + later() + "b"; }
function number_param_30(n: number): any { return n * laterN() - laterN(); }
function number_param_31(n: number): any { return n - 1 - laterN(); }
function number_param_32(n: number): any { return n * 2 + n * laterN(); }
function number_param_33(n: number): any { return n < laterN(); }
function number_param_34(n: number): any { return n * 2 < laterN(); }
function number_param_35(n: number): any { return n + laterN(); }
function number_param_36(n: number): any { return n == later(); }
function number_param_37(n: number): any { return "a".concat(n, later()); }
function number_param_38(n: number): any { return "a".concat(n) + later(); }
function number_param_39(n: number): any { return "a".concat(String(n), later()); }
function number_param_40(n: number): any { return "a".concat(`${n}`, n, later()); }
function number_param_41(n: number): any { return String(n).concat(later()); }
function number_param_42(n: number): any { return "x".concat("a", n, later(), n, "b"); }
function number_param_43(n: number): any { return [n, later()].join("-"); }
function number_param_44(n: number): any { return [n].join("-") + later(); }
function number_param_45(n: number): any { return ["a", n].join(later()); }
function number_param_46(n: number): any { return [n, [n, later()]].join(); }
function number_param_47(n: number): any { return "a" + [n] + later() + "b"; }
function number_param_48(n: number): any { return `${[n, 1]}${later()}`; }
function number_param_49(n: number): any { return parseInt(n) + later(); }
function number_param_50(n: number): any { return parseFloat(n) + later(); }
function number_param_51(n: number): any { return isNaN(n) + later(); }
function number_param_52(n: number): any { return isFinite(n) + later(); }
function number_param_53(n: number): any { return Math.max(n, laterN()); }
function number_param_54(n: number): any { return Math.abs(n) + later(); }
function number_param_55(n: number): any { return Math.floor(n) + later(); }
function number_param_56(n: number): any { return Math.pow(n, laterN()) + later(); }
function number_param_57(n: number): any { return "abcdefghijkl".slice(n, laterN()); }
function number_param_58(n: number): any { return "abcdefghijkl".charAt(n) + later(); }
function number_param_59(n: number): any { return "abcdefghijkl".indexOf(n, laterN()); }
function number_param_60(n: number): any { return "abcdefghijkl".padEnd(n, later()); }
function number_param_61(n: number): any { return "ab".repeat(n) + later(); }
function number_param_62(n: number): any { return "a7b".replace("7", n) + later(); }
function number_param_63(n: number): any { return "a7b".split(n) + later(); }
function number_param_64(n: number): any { return "a7b".includes(n) + later(); }
function number_param_65(n: number): any { return encodeURIComponent(n) + later(); }
function number_param_66(n: number): any { return new String(n) + later(); }
function number_param_67(n: number): any { return new Number(n) + later(); }
function number_param_68(n: number): any { return String.raw`${n}${later()}`; }
function number_param_69(n: number): any { return String.raw({ raw: ["a", "b", "c"] }, n, later()); }
function number_param_70(n: number): any { return table[n] + later(); }
function number_param_71(n: number): any { return (table[n] = later()); }
function number_param_72(n: number): any { return (n in table) + later(); }
function number_param_73(n: number): any { return (n as any).length + later(); }
function number_param_74(n: number): any { return String(n).length + later(); }
function number_param_75(n: number): any { return `${n}`.length + later(); }
function number_param_76(n: number): any { return String(n).slice(0, laterN()); }
function number_param_77(n: number): any { return String(n) === later(); }
function number_param_78(n: number): any { return String(n) < later(); }
function number_param_79(n: number): any { return `${n}` === `${later()}`; }
function number_param_80(n: number): any { return Number(n) * laterN() + laterN(); }
function number_param_81(n: number): any { return Symbol(n).toString() + later(); }
function number_param_82(n: number): any { return RegExp(n).source + later(); }
function number_param_83(n: number): any { return Array(3).fill(0).join(n) + later(); }
function number_param_84(n: number): any { return loop(() => { s = s + n + later(); }); }
function number_param_85(n: number): any { return loop(() => { s = s + String(n) + later(); }); }
function number_param_86(n: number): any { return loop(() => { s = s + `${n}` + later(); }); }
function number_param_87(n: number): any { return loop(() => { s = s + "[" + n + "]" + later(); }); }
function number_param_88(n: number): any { return loop(() => { s += n + later(); }); }
function number_param_89(n: number): any { return loop(() => { s += String(n) + later(); }); }
function number_param_90(n: number): any { return loop(() => { s += `${n}${later()}`; }); }
function number_param_91(n: number): any { return loop(() => { s += n; s += later(); }); }
function number_param_92(n: number): any { return loop(() => { s = s + n; s = s + later(); }); }
function number_param_93(n: number): any { return loop(() => { s = "a" + n + later(); }); }
function number_param_94(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + n + later(); return t; }
function number_param_95(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(n) + later(); return t; }
function number_param_96(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${n}` + later(); return t; }
function number_param_97(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + n + "]" + later(); return t; }
function number_param_98(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += n + later(); return t; }
function number_param_99(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += String(n) + later(); return t; }
function number_param_100(n: number): any { let t = "x"; for (let i = 0; i < two; i++) { t += n; t += later(); } return t; }
function number_param_101(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + n + later(); return t; }
function number_module_0(n: number): any { return "a" + String(mod_number) + later() + "b"; }
function number_module_1(n: number): any { return "a" + String(mod_number) + later(); }
function number_module_2(n: number): any { return String(mod_number) + later(); }
function number_module_3(n: number): any { return String(mod_number) + later() + "b"; }
function number_module_4(n: number): any { return later() + String(mod_number) + later() + "b"; }
function number_module_5(n: number): any { return "a" + `${mod_number}` + later() + "b"; }
function number_module_6(n: number): any { return `a${mod_number}${later()}b`; }
function number_module_7(n: number): any { return `${mod_number}:${later()}`; }
function number_module_8(n: number): any { return `${mod_number}${later()}`; }
function number_module_9(n: number): any { return `${mod_number}${mod_number}${later()}`; }
function number_module_10(n: number): any { return `a${String(mod_number)}${later()}`; }
function number_module_11(n: number): any { return "a" + mod_number + later() + "b"; }
function number_module_12(n: number): any { return "a" + mod_number + later(); }
function number_module_13(n: number): any { return mod_number + "a" + later(); }
function number_module_14(n: number): any { return mod_number + "a" + later() + "b"; }
function number_module_15(n: number): any { return later() + mod_number + later(); }
function number_module_16(n: number): any { return mod_number + mod_number + later(); }
function number_module_17(n: number): any { return (mod_number as any).toString() + later(); }
function number_module_18(n: number): any { return "a" + (mod_number as any).toString() + later() + "b"; }
function number_module_19(n: number): any { return `${(mod_number as any).toString()}${later()}`; }
function number_module_20(n: number): any { return Number(mod_number) + later(); }
function number_module_21(n: number): any { return "a" + Number(mod_number) + later() + "b"; }
function number_module_22(n: number): any { return `${Number(mod_number)}${later()}`; }
function number_module_23(n: number): any { return "a" + (+mod_number) + later() + "b"; }
function number_module_24(n: number): any { return "a" + (-mod_number) + later(); }
function number_module_25(n: number): any { return (mod_number * 2) + later(); }
function number_module_26(n: number): any { return "a" + mod_number * 2 + later() + "b"; }
function number_module_27(n: number): any { return "a" + (mod_number - 1) + later() + "b"; }
function number_module_28(n: number): any { return "a" + (mod_number | 0) + later() + "b"; }
function number_module_29(n: number): any { return "a" + mod_number ** 2 + later() + "b"; }
function number_module_30(n: number): any { return mod_number * laterN() - laterN(); }
function number_module_31(n: number): any { return mod_number - 1 - laterN(); }
function number_module_32(n: number): any { return mod_number * 2 + mod_number * laterN(); }
function number_module_33(n: number): any { return mod_number < laterN(); }
function number_module_34(n: number): any { return mod_number * 2 < laterN(); }
function number_module_35(n: number): any { return mod_number + laterN(); }
function number_module_36(n: number): any { return mod_number == later(); }
function number_module_37(n: number): any { return "a".concat(mod_number, later()); }
function number_module_38(n: number): any { return "a".concat(mod_number) + later(); }
function number_module_39(n: number): any { return "a".concat(String(mod_number), later()); }
function number_module_40(n: number): any { return "a".concat(`${mod_number}`, mod_number, later()); }
function number_module_41(n: number): any { return String(mod_number).concat(later()); }
function number_module_42(n: number): any { return "x".concat("a", mod_number, later(), mod_number, "b"); }
function number_module_43(n: number): any { return [mod_number, later()].join("-"); }
function number_module_44(n: number): any { return [mod_number].join("-") + later(); }
function number_module_45(n: number): any { return ["a", mod_number].join(later()); }
function number_module_46(n: number): any { return [mod_number, [mod_number, later()]].join(); }
function number_module_47(n: number): any { return "a" + [mod_number] + later() + "b"; }
function number_module_48(n: number): any { return `${[mod_number, 1]}${later()}`; }
function number_module_49(n: number): any { return parseInt(mod_number) + later(); }
function number_module_50(n: number): any { return parseFloat(mod_number) + later(); }
function number_module_51(n: number): any { return isNaN(mod_number) + later(); }
function number_module_52(n: number): any { return isFinite(mod_number) + later(); }
function number_module_53(n: number): any { return Math.max(mod_number, laterN()); }
function number_module_54(n: number): any { return Math.abs(mod_number) + later(); }
function number_module_55(n: number): any { return Math.floor(mod_number) + later(); }
function number_module_56(n: number): any { return Math.pow(mod_number, laterN()) + later(); }
function number_module_57(n: number): any { return "abcdefghijkl".slice(mod_number, laterN()); }
function number_module_58(n: number): any { return "abcdefghijkl".charAt(mod_number) + later(); }
function number_module_59(n: number): any { return "abcdefghijkl".indexOf(mod_number, laterN()); }
function number_module_60(n: number): any { return "abcdefghijkl".padEnd(mod_number, later()); }
function number_module_61(n: number): any { return "ab".repeat(mod_number) + later(); }
function number_module_62(n: number): any { return "a7b".replace("7", mod_number) + later(); }
function number_module_63(n: number): any { return "a7b".split(mod_number) + later(); }
function number_module_64(n: number): any { return "a7b".includes(mod_number) + later(); }
function number_module_65(n: number): any { return encodeURIComponent(mod_number) + later(); }
function number_module_66(n: number): any { return new String(mod_number) + later(); }
function number_module_67(n: number): any { return new Number(mod_number) + later(); }
function number_module_68(n: number): any { return String.raw`${mod_number}${later()}`; }
function number_module_69(n: number): any { return String.raw({ raw: ["a", "b", "c"] }, mod_number, later()); }
function number_module_70(n: number): any { return table[mod_number] + later(); }
function number_module_71(n: number): any { return (table[mod_number] = later()); }
function number_module_72(n: number): any { return (mod_number in table) + later(); }
function number_module_73(n: number): any { return (mod_number as any).length + later(); }
function number_module_74(n: number): any { return String(mod_number).length + later(); }
function number_module_75(n: number): any { return `${mod_number}`.length + later(); }
function number_module_76(n: number): any { return String(mod_number).slice(0, laterN()); }
function number_module_77(n: number): any { return String(mod_number) === later(); }
function number_module_78(n: number): any { return String(mod_number) < later(); }
function number_module_79(n: number): any { return `${mod_number}` === `${later()}`; }
function number_module_80(n: number): any { return Number(mod_number) * laterN() + laterN(); }
function number_module_81(n: number): any { return Symbol(mod_number).toString() + later(); }
function number_module_82(n: number): any { return RegExp(mod_number).source + later(); }
function number_module_83(n: number): any { return Array(3).fill(0).join(mod_number) + later(); }
function number_module_84(n: number): any { return loop(() => { s = s + mod_number + later(); }); }
function number_module_85(n: number): any { return loop(() => { s = s + String(mod_number) + later(); }); }
function number_module_86(n: number): any { return loop(() => { s = s + `${mod_number}` + later(); }); }
function number_module_87(n: number): any { return loop(() => { s = s + "[" + mod_number + "]" + later(); }); }
function number_module_88(n: number): any { return loop(() => { s += mod_number + later(); }); }
function number_module_89(n: number): any { return loop(() => { s += String(mod_number) + later(); }); }
function number_module_90(n: number): any { return loop(() => { s += `${mod_number}${later()}`; }); }
function number_module_91(n: number): any { return loop(() => { s += mod_number; s += later(); }); }
function number_module_92(n: number): any { return loop(() => { s = s + mod_number; s = s + later(); }); }
function number_module_93(n: number): any { return loop(() => { s = "a" + mod_number + later(); }); }
function number_module_94(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + mod_number + later(); return t; }
function number_module_95(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(mod_number) + later(); return t; }
function number_module_96(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${mod_number}` + later(); return t; }
function number_module_97(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + mod_number + "]" + later(); return t; }
function number_module_98(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += mod_number + later(); return t; }
function number_module_99(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += String(mod_number) + later(); return t; }
function number_module_100(n: number): any { let t = "x"; for (let i = 0; i < two; i++) { t += mod_number; t += later(); } return t; }
function number_module_101(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + mod_number + later(); return t; }
function number_element_0(n: number): any { return "a" + String(list_number[0]) + later() + "b"; }
function number_element_1(n: number): any { return "a" + String(list_number[0]) + later(); }
function number_element_2(n: number): any { return String(list_number[0]) + later(); }
function number_element_3(n: number): any { return String(list_number[0]) + later() + "b"; }
function number_element_4(n: number): any { return later() + String(list_number[0]) + later() + "b"; }
function number_element_5(n: number): any { return "a" + `${list_number[0]}` + later() + "b"; }
function number_element_6(n: number): any { return `a${list_number[0]}${later()}b`; }
function number_element_7(n: number): any { return `${list_number[0]}:${later()}`; }
function number_element_8(n: number): any { return `${list_number[0]}${later()}`; }
function number_element_9(n: number): any { return `${list_number[0]}${list_number[0]}${later()}`; }
function number_element_10(n: number): any { return `a${String(list_number[0])}${later()}`; }
function number_element_11(n: number): any { return "a" + list_number[0] + later() + "b"; }
function number_element_12(n: number): any { return "a" + list_number[0] + later(); }
function number_element_13(n: number): any { return list_number[0] + "a" + later(); }
function number_element_14(n: number): any { return list_number[0] + "a" + later() + "b"; }
function number_element_15(n: number): any { return later() + list_number[0] + later(); }
function number_element_16(n: number): any { return list_number[0] + list_number[0] + later(); }
function number_element_17(n: number): any { return (list_number[0] as any).toString() + later(); }
function number_element_18(n: number): any { return "a" + (list_number[0] as any).toString() + later() + "b"; }
function number_element_19(n: number): any { return `${(list_number[0] as any).toString()}${later()}`; }
function number_element_20(n: number): any { return Number(list_number[0]) + later(); }
function number_element_21(n: number): any { return "a" + Number(list_number[0]) + later() + "b"; }
function number_element_22(n: number): any { return `${Number(list_number[0])}${later()}`; }
function number_element_23(n: number): any { return "a" + (+list_number[0]) + later() + "b"; }
function number_element_24(n: number): any { return "a" + (-list_number[0]) + later(); }
function number_element_25(n: number): any { return (list_number[0] * 2) + later(); }
function number_element_26(n: number): any { return "a" + list_number[0] * 2 + later() + "b"; }
function number_element_27(n: number): any { return "a" + (list_number[0] - 1) + later() + "b"; }
function number_element_28(n: number): any { return "a" + (list_number[0] | 0) + later() + "b"; }
function number_element_29(n: number): any { return "a" + list_number[0] ** 2 + later() + "b"; }
function number_element_30(n: number): any { return list_number[0] * laterN() - laterN(); }
function number_element_31(n: number): any { return list_number[0] - 1 - laterN(); }
function number_element_32(n: number): any { return list_number[0] * 2 + list_number[0] * laterN(); }
function number_element_33(n: number): any { return list_number[0] < laterN(); }
function number_element_34(n: number): any { return list_number[0] * 2 < laterN(); }
function number_element_35(n: number): any { return list_number[0] + laterN(); }
function number_element_36(n: number): any { return list_number[0] == later(); }
function number_element_37(n: number): any { return "a".concat(list_number[0], later()); }
function number_element_38(n: number): any { return "a".concat(list_number[0]) + later(); }
function number_element_39(n: number): any { return "a".concat(String(list_number[0]), later()); }
function number_element_40(n: number): any { return "a".concat(`${list_number[0]}`, list_number[0], later()); }
function number_element_41(n: number): any { return String(list_number[0]).concat(later()); }
function number_element_42(n: number): any { return "x".concat("a", list_number[0], later(), list_number[0], "b"); }
function number_element_43(n: number): any { return [list_number[0], later()].join("-"); }
function number_element_44(n: number): any { return [list_number[0]].join("-") + later(); }
function number_element_45(n: number): any { return ["a", list_number[0]].join(later()); }
function number_element_46(n: number): any { return [list_number[0], [list_number[0], later()]].join(); }
function number_element_47(n: number): any { return "a" + [list_number[0]] + later() + "b"; }
function number_element_48(n: number): any { return `${[list_number[0], 1]}${later()}`; }
function number_element_49(n: number): any { return parseInt(list_number[0]) + later(); }
function number_element_50(n: number): any { return parseFloat(list_number[0]) + later(); }
function number_element_51(n: number): any { return isNaN(list_number[0]) + later(); }
function number_element_52(n: number): any { return isFinite(list_number[0]) + later(); }
function number_element_53(n: number): any { return Math.max(list_number[0], laterN()); }
function number_element_54(n: number): any { return Math.abs(list_number[0]) + later(); }
function number_element_55(n: number): any { return Math.floor(list_number[0]) + later(); }
function number_element_56(n: number): any { return Math.pow(list_number[0], laterN()) + later(); }
function number_element_57(n: number): any { return "abcdefghijkl".slice(list_number[0], laterN()); }
function number_element_58(n: number): any { return "abcdefghijkl".charAt(list_number[0]) + later(); }
function number_element_59(n: number): any { return "abcdefghijkl".indexOf(list_number[0], laterN()); }
function number_element_60(n: number): any { return "abcdefghijkl".padEnd(list_number[0], later()); }
function number_element_61(n: number): any { return "ab".repeat(list_number[0]) + later(); }
function number_element_62(n: number): any { return "a7b".replace("7", list_number[0]) + later(); }
function number_element_63(n: number): any { return "a7b".split(list_number[0]) + later(); }
function number_element_64(n: number): any { return "a7b".includes(list_number[0]) + later(); }
function number_element_65(n: number): any { return encodeURIComponent(list_number[0]) + later(); }
function number_element_66(n: number): any { return new String(list_number[0]) + later(); }
function number_element_67(n: number): any { return new Number(list_number[0]) + later(); }
function number_element_68(n: number): any { return String.raw`${list_number[0]}${later()}`; }
function number_element_69(n: number): any { return String.raw({ raw: ["a", "b", "c"] }, list_number[0], later()); }
function number_element_70(n: number): any { return table[list_number[0]] + later(); }
function number_element_71(n: number): any { return (table[list_number[0]] = later()); }
function number_element_72(n: number): any { return (list_number[0] in table) + later(); }
function number_element_73(n: number): any { return (list_number[0] as any).length + later(); }
function number_element_74(n: number): any { return String(list_number[0]).length + later(); }
function number_element_75(n: number): any { return `${list_number[0]}`.length + later(); }
function number_element_76(n: number): any { return String(list_number[0]).slice(0, laterN()); }
function number_element_77(n: number): any { return String(list_number[0]) === later(); }
function number_element_78(n: number): any { return String(list_number[0]) < later(); }
function number_element_79(n: number): any { return `${list_number[0]}` === `${later()}`; }
function number_element_80(n: number): any { return Number(list_number[0]) * laterN() + laterN(); }
function number_element_81(n: number): any { return Symbol(list_number[0]).toString() + later(); }
function number_element_82(n: number): any { return RegExp(list_number[0]).source + later(); }
function number_element_83(n: number): any { return Array(3).fill(0).join(list_number[0]) + later(); }
function number_element_84(n: number): any { return loop(() => { s = s + list_number[0] + later(); }); }
function number_element_85(n: number): any { return loop(() => { s = s + String(list_number[0]) + later(); }); }
function number_element_86(n: number): any { return loop(() => { s = s + `${list_number[0]}` + later(); }); }
function number_element_87(n: number): any { return loop(() => { s = s + "[" + list_number[0] + "]" + later(); }); }
function number_element_88(n: number): any { return loop(() => { s += list_number[0] + later(); }); }
function number_element_89(n: number): any { return loop(() => { s += String(list_number[0]) + later(); }); }
function number_element_90(n: number): any { return loop(() => { s += `${list_number[0]}${later()}`; }); }
function number_element_91(n: number): any { return loop(() => { s += list_number[0]; s += later(); }); }
function number_element_92(n: number): any { return loop(() => { s = s + list_number[0]; s = s + later(); }); }
function number_element_93(n: number): any { return loop(() => { s = "a" + list_number[0] + later(); }); }
function number_element_94(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + list_number[0] + later(); return t; }
function number_element_95(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(list_number[0]) + later(); return t; }
function number_element_96(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${list_number[0]}` + later(); return t; }
function number_element_97(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + list_number[0] + "]" + later(); return t; }
function number_element_98(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += list_number[0] + later(); return t; }
function number_element_99(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += String(list_number[0]) + later(); return t; }
function number_element_100(n: number): any { let t = "x"; for (let i = 0; i < two; i++) { t += list_number[0]; t += later(); } return t; }
function number_element_101(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + list_number[0] + later(); return t; }
function number_field_0(n: number): any { return "a" + String(rec_number.f) + later() + "b"; }
function number_field_1(n: number): any { return "a" + String(rec_number.f) + later(); }
function number_field_2(n: number): any { return String(rec_number.f) + later(); }
function number_field_3(n: number): any { return String(rec_number.f) + later() + "b"; }
function number_field_4(n: number): any { return later() + String(rec_number.f) + later() + "b"; }
function number_field_5(n: number): any { return "a" + `${rec_number.f}` + later() + "b"; }
function number_field_6(n: number): any { return `a${rec_number.f}${later()}b`; }
function number_field_7(n: number): any { return `${rec_number.f}:${later()}`; }
function number_field_8(n: number): any { return `${rec_number.f}${later()}`; }
function number_field_9(n: number): any { return `${rec_number.f}${rec_number.f}${later()}`; }
function number_field_10(n: number): any { return `a${String(rec_number.f)}${later()}`; }
function number_field_11(n: number): any { return "a" + rec_number.f + later() + "b"; }
function number_field_12(n: number): any { return "a" + rec_number.f + later(); }
function number_field_13(n: number): any { return rec_number.f + "a" + later(); }
function number_field_14(n: number): any { return rec_number.f + "a" + later() + "b"; }
function number_field_15(n: number): any { return later() + rec_number.f + later(); }
function number_field_16(n: number): any { return rec_number.f + rec_number.f + later(); }
function number_field_17(n: number): any { return (rec_number.f as any).toString() + later(); }
function number_field_18(n: number): any { return "a" + (rec_number.f as any).toString() + later() + "b"; }
function number_field_19(n: number): any { return `${(rec_number.f as any).toString()}${later()}`; }
function number_field_20(n: number): any { return Number(rec_number.f) + later(); }
function number_field_21(n: number): any { return "a" + Number(rec_number.f) + later() + "b"; }
function number_field_22(n: number): any { return `${Number(rec_number.f)}${later()}`; }
function number_field_23(n: number): any { return "a" + (+rec_number.f) + later() + "b"; }
function number_field_24(n: number): any { return "a" + (-rec_number.f) + later(); }
function number_field_25(n: number): any { return (rec_number.f * 2) + later(); }
function number_field_26(n: number): any { return "a" + rec_number.f * 2 + later() + "b"; }
function number_field_27(n: number): any { return "a" + (rec_number.f - 1) + later() + "b"; }
function number_field_28(n: number): any { return "a" + (rec_number.f | 0) + later() + "b"; }
function number_field_29(n: number): any { return "a" + rec_number.f ** 2 + later() + "b"; }
function number_field_30(n: number): any { return rec_number.f * laterN() - laterN(); }
function number_field_31(n: number): any { return rec_number.f - 1 - laterN(); }
function number_field_32(n: number): any { return rec_number.f * 2 + rec_number.f * laterN(); }
function number_field_33(n: number): any { return rec_number.f < laterN(); }
function number_field_34(n: number): any { return rec_number.f * 2 < laterN(); }
function number_field_35(n: number): any { return rec_number.f + laterN(); }
function number_field_36(n: number): any { return rec_number.f == later(); }
function number_field_37(n: number): any { return "a".concat(rec_number.f, later()); }
function number_field_38(n: number): any { return "a".concat(rec_number.f) + later(); }
function number_field_39(n: number): any { return "a".concat(String(rec_number.f), later()); }
function number_field_40(n: number): any { return "a".concat(`${rec_number.f}`, rec_number.f, later()); }
function number_field_41(n: number): any { return String(rec_number.f).concat(later()); }
function number_field_42(n: number): any { return "x".concat("a", rec_number.f, later(), rec_number.f, "b"); }
function number_field_43(n: number): any { return [rec_number.f, later()].join("-"); }
function number_field_44(n: number): any { return [rec_number.f].join("-") + later(); }
function number_field_45(n: number): any { return ["a", rec_number.f].join(later()); }
function number_field_46(n: number): any { return [rec_number.f, [rec_number.f, later()]].join(); }
function number_field_47(n: number): any { return "a" + [rec_number.f] + later() + "b"; }
function number_field_48(n: number): any { return `${[rec_number.f, 1]}${later()}`; }
function number_field_49(n: number): any { return parseInt(rec_number.f) + later(); }
function number_field_50(n: number): any { return parseFloat(rec_number.f) + later(); }
function number_field_51(n: number): any { return isNaN(rec_number.f) + later(); }
function number_field_52(n: number): any { return isFinite(rec_number.f) + later(); }
function number_field_53(n: number): any { return Math.max(rec_number.f, laterN()); }
function number_field_54(n: number): any { return Math.abs(rec_number.f) + later(); }
function number_field_55(n: number): any { return Math.floor(rec_number.f) + later(); }
function number_field_56(n: number): any { return Math.pow(rec_number.f, laterN()) + later(); }
function number_field_57(n: number): any { return "abcdefghijkl".slice(rec_number.f, laterN()); }
function number_field_58(n: number): any { return "abcdefghijkl".charAt(rec_number.f) + later(); }
function number_field_59(n: number): any { return "abcdefghijkl".indexOf(rec_number.f, laterN()); }
function number_field_60(n: number): any { return "abcdefghijkl".padEnd(rec_number.f, later()); }
function number_field_61(n: number): any { return "ab".repeat(rec_number.f) + later(); }
function number_field_62(n: number): any { return "a7b".replace("7", rec_number.f) + later(); }
function number_field_63(n: number): any { return "a7b".split(rec_number.f) + later(); }
function number_field_64(n: number): any { return "a7b".includes(rec_number.f) + later(); }
function number_field_65(n: number): any { return encodeURIComponent(rec_number.f) + later(); }
function number_field_66(n: number): any { return new String(rec_number.f) + later(); }
function number_field_67(n: number): any { return new Number(rec_number.f) + later(); }
function number_field_68(n: number): any { return String.raw`${rec_number.f}${later()}`; }
function number_field_69(n: number): any { return String.raw({ raw: ["a", "b", "c"] }, rec_number.f, later()); }
function number_field_70(n: number): any { return table[rec_number.f] + later(); }
function number_field_71(n: number): any { return (table[rec_number.f] = later()); }
function number_field_72(n: number): any { return (rec_number.f in table) + later(); }
function number_field_73(n: number): any { return (rec_number.f as any).length + later(); }
function number_field_74(n: number): any { return String(rec_number.f).length + later(); }
function number_field_75(n: number): any { return `${rec_number.f}`.length + later(); }
function number_field_76(n: number): any { return String(rec_number.f).slice(0, laterN()); }
function number_field_77(n: number): any { return String(rec_number.f) === later(); }
function number_field_78(n: number): any { return String(rec_number.f) < later(); }
function number_field_79(n: number): any { return `${rec_number.f}` === `${later()}`; }
function number_field_80(n: number): any { return Number(rec_number.f) * laterN() + laterN(); }
function number_field_81(n: number): any { return Symbol(rec_number.f).toString() + later(); }
function number_field_82(n: number): any { return RegExp(rec_number.f).source + later(); }
function number_field_83(n: number): any { return Array(3).fill(0).join(rec_number.f) + later(); }
function number_field_84(n: number): any { return loop(() => { s = s + rec_number.f + later(); }); }
function number_field_85(n: number): any { return loop(() => { s = s + String(rec_number.f) + later(); }); }
function number_field_86(n: number): any { return loop(() => { s = s + `${rec_number.f}` + later(); }); }
function number_field_87(n: number): any { return loop(() => { s = s + "[" + rec_number.f + "]" + later(); }); }
function number_field_88(n: number): any { return loop(() => { s += rec_number.f + later(); }); }
function number_field_89(n: number): any { return loop(() => { s += String(rec_number.f) + later(); }); }
function number_field_90(n: number): any { return loop(() => { s += `${rec_number.f}${later()}`; }); }
function number_field_91(n: number): any { return loop(() => { s += rec_number.f; s += later(); }); }
function number_field_92(n: number): any { return loop(() => { s = s + rec_number.f; s = s + later(); }); }
function number_field_93(n: number): any { return loop(() => { s = "a" + rec_number.f + later(); }); }
function number_field_94(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + rec_number.f + later(); return t; }
function number_field_95(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(rec_number.f) + later(); return t; }
function number_field_96(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${rec_number.f}` + later(); return t; }
function number_field_97(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + rec_number.f + "]" + later(); return t; }
function number_field_98(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += rec_number.f + later(); return t; }
function number_field_99(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += String(rec_number.f) + later(); return t; }
function number_field_100(n: number): any { let t = "x"; for (let i = 0; i < two; i++) { t += rec_number.f; t += later(); } return t; }
function number_field_101(n: number): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + rec_number.f + later(); return t; }
function number_local_0(n: number): any { const m: number = n; return "a" + String(m) + later() + "b"; }
function number_local_1(n: number): any { const m: number = n; return "a" + String(m) + later(); }
function number_local_2(n: number): any { const m: number = n; return String(m) + later(); }
function number_local_3(n: number): any { const m: number = n; return String(m) + later() + "b"; }
function number_local_4(n: number): any { const m: number = n; return later() + String(m) + later() + "b"; }
function number_local_5(n: number): any { const m: number = n; return "a" + `${m}` + later() + "b"; }
function number_local_6(n: number): any { const m: number = n; return `a${m}${later()}b`; }
function number_local_7(n: number): any { const m: number = n; return `${m}:${later()}`; }
function number_local_8(n: number): any { const m: number = n; return `${m}${later()}`; }
function number_local_9(n: number): any { const m: number = n; return `${m}${m}${later()}`; }
function number_local_10(n: number): any { const m: number = n; return `a${String(m)}${later()}`; }
function number_local_11(n: number): any { const m: number = n; return "a" + m + later() + "b"; }
function number_local_12(n: number): any { const m: number = n; return "a" + m + later(); }
function number_local_13(n: number): any { const m: number = n; return m + "a" + later(); }
function number_local_14(n: number): any { const m: number = n; return m + "a" + later() + "b"; }
function number_local_15(n: number): any { const m: number = n; return later() + m + later(); }
function number_local_16(n: number): any { const m: number = n; return m + m + later(); }
function number_local_17(n: number): any { const m: number = n; return (m as any).toString() + later(); }
function number_local_18(n: number): any { const m: number = n; return "a" + (m as any).toString() + later() + "b"; }
function number_local_19(n: number): any { const m: number = n; return `${(m as any).toString()}${later()}`; }
function number_local_20(n: number): any { const m: number = n; return Number(m) + later(); }
function number_local_21(n: number): any { const m: number = n; return "a" + Number(m) + later() + "b"; }
function number_local_22(n: number): any { const m: number = n; return `${Number(m)}${later()}`; }
function number_local_23(n: number): any { const m: number = n; return "a" + (+m) + later() + "b"; }
function number_local_24(n: number): any { const m: number = n; return "a" + (-m) + later(); }
function number_local_25(n: number): any { const m: number = n; return (m * 2) + later(); }
function number_local_26(n: number): any { const m: number = n; return "a" + m * 2 + later() + "b"; }
function number_local_27(n: number): any { const m: number = n; return "a" + (m - 1) + later() + "b"; }
function number_local_28(n: number): any { const m: number = n; return "a" + (m | 0) + later() + "b"; }
function number_local_29(n: number): any { const m: number = n; return "a" + m ** 2 + later() + "b"; }
function number_local_30(n: number): any { const m: number = n; return m * laterN() - laterN(); }
function number_local_31(n: number): any { const m: number = n; return m - 1 - laterN(); }
function number_local_32(n: number): any { const m: number = n; return m * 2 + m * laterN(); }
function number_local_33(n: number): any { const m: number = n; return m < laterN(); }
function number_local_34(n: number): any { const m: number = n; return m * 2 < laterN(); }
function number_local_35(n: number): any { const m: number = n; return m + laterN(); }
function number_local_36(n: number): any { const m: number = n; return m == later(); }
function number_local_37(n: number): any { const m: number = n; return "a".concat(m, later()); }
function number_local_38(n: number): any { const m: number = n; return "a".concat(m) + later(); }
function number_local_39(n: number): any { const m: number = n; return "a".concat(String(m), later()); }
function number_local_40(n: number): any { const m: number = n; return "a".concat(`${m}`, m, later()); }
function number_local_41(n: number): any { const m: number = n; return String(m).concat(later()); }
function number_local_42(n: number): any { const m: number = n; return "x".concat("a", m, later(), m, "b"); }
function number_local_43(n: number): any { const m: number = n; return [m, later()].join("-"); }
function number_local_44(n: number): any { const m: number = n; return [m].join("-") + later(); }
function number_local_45(n: number): any { const m: number = n; return ["a", m].join(later()); }
function number_local_46(n: number): any { const m: number = n; return [m, [m, later()]].join(); }
function number_local_47(n: number): any { const m: number = n; return "a" + [m] + later() + "b"; }
function number_local_48(n: number): any { const m: number = n; return `${[m, 1]}${later()}`; }
function number_local_49(n: number): any { const m: number = n; return parseInt(m) + later(); }
function number_local_50(n: number): any { const m: number = n; return parseFloat(m) + later(); }
function number_local_51(n: number): any { const m: number = n; return isNaN(m) + later(); }
function number_local_52(n: number): any { const m: number = n; return isFinite(m) + later(); }
function number_local_53(n: number): any { const m: number = n; return Math.max(m, laterN()); }
function number_local_54(n: number): any { const m: number = n; return Math.abs(m) + later(); }
function number_local_55(n: number): any { const m: number = n; return Math.floor(m) + later(); }
function number_local_56(n: number): any { const m: number = n; return Math.pow(m, laterN()) + later(); }
function number_local_57(n: number): any { const m: number = n; return "abcdefghijkl".slice(m, laterN()); }
function number_local_58(n: number): any { const m: number = n; return "abcdefghijkl".charAt(m) + later(); }
function number_local_59(n: number): any { const m: number = n; return "abcdefghijkl".indexOf(m, laterN()); }
function number_local_60(n: number): any { const m: number = n; return "abcdefghijkl".padEnd(m, later()); }
function number_local_61(n: number): any { const m: number = n; return "ab".repeat(m) + later(); }
function number_local_62(n: number): any { const m: number = n; return "a7b".replace("7", m) + later(); }
function number_local_63(n: number): any { const m: number = n; return "a7b".split(m) + later(); }
function number_local_64(n: number): any { const m: number = n; return "a7b".includes(m) + later(); }
function number_local_65(n: number): any { const m: number = n; return encodeURIComponent(m) + later(); }
function number_local_66(n: number): any { const m: number = n; return new String(m) + later(); }
function number_local_67(n: number): any { const m: number = n; return new Number(m) + later(); }
function number_local_68(n: number): any { const m: number = n; return String.raw`${m}${later()}`; }
function number_local_69(n: number): any { const m: number = n; return String.raw({ raw: ["a", "b", "c"] }, m, later()); }
function number_local_70(n: number): any { const m: number = n; return table[m] + later(); }
function number_local_71(n: number): any { const m: number = n; return (table[m] = later()); }
function number_local_72(n: number): any { const m: number = n; return (m in table) + later(); }
function number_local_73(n: number): any { const m: number = n; return (m as any).length + later(); }
function number_local_74(n: number): any { const m: number = n; return String(m).length + later(); }
function number_local_75(n: number): any { const m: number = n; return `${m}`.length + later(); }
function number_local_76(n: number): any { const m: number = n; return String(m).slice(0, laterN()); }
function number_local_77(n: number): any { const m: number = n; return String(m) === later(); }
function number_local_78(n: number): any { const m: number = n; return String(m) < later(); }
function number_local_79(n: number): any { const m: number = n; return `${m}` === `${later()}`; }
function number_local_80(n: number): any { const m: number = n; return Number(m) * laterN() + laterN(); }
function number_local_81(n: number): any { const m: number = n; return Symbol(m).toString() + later(); }
function number_local_82(n: number): any { const m: number = n; return RegExp(m).source + later(); }
function number_local_83(n: number): any { const m: number = n; return Array(3).fill(0).join(m) + later(); }
function number_local_84(n: number): any { const m: number = n; return loop(() => { s = s + m + later(); }); }
function number_local_85(n: number): any { const m: number = n; return loop(() => { s = s + String(m) + later(); }); }
function number_local_86(n: number): any { const m: number = n; return loop(() => { s = s + `${m}` + later(); }); }
function number_local_87(n: number): any { const m: number = n; return loop(() => { s = s + "[" + m + "]" + later(); }); }
function number_local_88(n: number): any { const m: number = n; return loop(() => { s += m + later(); }); }
function number_local_89(n: number): any { const m: number = n; return loop(() => { s += String(m) + later(); }); }
function number_local_90(n: number): any { const m: number = n; return loop(() => { s += `${m}${later()}`; }); }
function number_local_91(n: number): any { const m: number = n; return loop(() => { s += m; s += later(); }); }
function number_local_92(n: number): any { const m: number = n; return loop(() => { s = s + m; s = s + later(); }); }
function number_local_93(n: number): any { const m: number = n; return loop(() => { s = "a" + m + later(); }); }
function number_local_94(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t = t + m + later(); return t; }
function number_local_95(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t = t + String(m) + later(); return t; }
function number_local_96(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t = t + `${m}` + later(); return t; }
function number_local_97(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + m + "]" + later(); return t; }
function number_local_98(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t += m + later(); return t; }
function number_local_99(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t += String(m) + later(); return t; }
function number_local_100(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) { t += m; t += later(); } return t; }
function number_local_101(n: number): any { const m: number = n; let t = "x"; for (let i = 0; i < two; i++) t += "a" + m + later(); return t; }
function string_param_0(n: string): any { return "a" + String(n) + later() + "b"; }
function string_param_1(n: string): any { return "a" + String(n) + later(); }
function string_param_2(n: string): any { return String(n) + later(); }
function string_param_3(n: string): any { return String(n) + later() + "b"; }
function string_param_4(n: string): any { return later() + String(n) + later() + "b"; }
function string_param_5(n: string): any { return "a" + `${n}` + later() + "b"; }
function string_param_6(n: string): any { return `a${n}${later()}b`; }
function string_param_7(n: string): any { return `${n}:${later()}`; }
function string_param_8(n: string): any { return `${n}${later()}`; }
function string_param_9(n: string): any { return `${n}${n}${later()}`; }
function string_param_10(n: string): any { return `a${String(n)}${later()}`; }
function string_param_11(n: string): any { return "a" + n + later() + "b"; }
function string_param_12(n: string): any { return "a" + n + later(); }
function string_param_13(n: string): any { return n + "a" + later(); }
function string_param_14(n: string): any { return n + "a" + later() + "b"; }
function string_param_15(n: string): any { return later() + n + later(); }
function string_param_16(n: string): any { return n + n + later(); }
function string_param_17(n: string): any { return (n as any).toString() + later(); }
function string_param_18(n: string): any { return "a" + (n as any).toString() + later() + "b"; }
function string_param_19(n: string): any { return `${(n as any).toString()}${later()}`; }
function string_param_20(n: string): any { return Number(n) + later(); }
function string_param_21(n: string): any { return "a" + Number(n) + later() + "b"; }
function string_param_22(n: string): any { return `${Number(n)}${later()}`; }
function string_param_23(n: string): any { return "a" + (+n) + later() + "b"; }
function string_param_24(n: string): any { return "a" + (-n) + later(); }
function string_param_25(n: string): any { return (n * 2) + later(); }
function string_param_26(n: string): any { return "a" + n * 2 + later() + "b"; }
function string_param_27(n: string): any { return "a" + (n - 1) + later() + "b"; }
function string_param_28(n: string): any { return "a" + (n | 0) + later() + "b"; }
function string_param_29(n: string): any { return "a" + n ** 2 + later() + "b"; }
function string_param_30(n: string): any { return n * laterN() - laterN(); }
function string_param_31(n: string): any { return n - 1 - laterN(); }
function string_param_32(n: string): any { return n * 2 + n * laterN(); }
function string_param_33(n: string): any { return n < laterN(); }
function string_param_34(n: string): any { return n * 2 < laterN(); }
function string_param_35(n: string): any { return n + laterN(); }
function string_param_36(n: string): any { return n == later(); }
function string_param_37(n: string): any { return "a".concat(n, later()); }
function string_param_38(n: string): any { return "a".concat(n) + later(); }
function string_param_39(n: string): any { return "a".concat(String(n), later()); }
function string_param_40(n: string): any { return "a".concat(`${n}`, n, later()); }
function string_param_41(n: string): any { return String(n).concat(later()); }
function string_param_42(n: string): any { return "x".concat("a", n, later(), n, "b"); }
function string_param_43(n: string): any { return [n, later()].join("-"); }
function string_param_44(n: string): any { return [n].join("-") + later(); }
function string_param_45(n: string): any { return ["a", n].join(later()); }
function string_param_46(n: string): any { return [n, [n, later()]].join(); }
function string_param_47(n: string): any { return "a" + [n] + later() + "b"; }
function string_param_48(n: string): any { return `${[n, 1]}${later()}`; }
function string_param_49(n: string): any { return parseInt(n) + later(); }
function string_param_50(n: string): any { return parseFloat(n) + later(); }
function string_param_51(n: string): any { return isNaN(n) + later(); }
function string_param_52(n: string): any { return isFinite(n) + later(); }
function string_param_53(n: string): any { return Math.max(n, laterN()); }
function string_param_54(n: string): any { return Math.abs(n) + later(); }
function string_param_55(n: string): any { return Math.floor(n) + later(); }
function string_param_56(n: string): any { return Math.pow(n, laterN()) + later(); }
function string_param_57(n: string): any { return "abcdefghijkl".slice(n, laterN()); }
function string_param_58(n: string): any { return "abcdefghijkl".charAt(n) + later(); }
function string_param_59(n: string): any { return "abcdefghijkl".indexOf(n, laterN()); }
function string_param_60(n: string): any { return "abcdefghijkl".padEnd(n, later()); }
function string_param_61(n: string): any { return "ab".repeat(n) + later(); }
function string_param_62(n: string): any { return "a7b".replace("7", n) + later(); }
function string_param_63(n: string): any { return "a7b".split(n) + later(); }
function string_param_64(n: string): any { return "a7b".includes(n) + later(); }
function string_param_65(n: string): any { return encodeURIComponent(n) + later(); }
function string_param_66(n: string): any { return new String(n) + later(); }
function string_param_67(n: string): any { return new Number(n) + later(); }
function string_param_68(n: string): any { return String.raw`${n}${later()}`; }
function string_param_69(n: string): any { return String.raw({ raw: ["a", "b", "c"] }, n, later()); }
function string_param_70(n: string): any { return table[n] + later(); }
function string_param_71(n: string): any { return (table[n] = later()); }
function string_param_72(n: string): any { return (n in table) + later(); }
function string_param_73(n: string): any { return (n as any).length + later(); }
function string_param_74(n: string): any { return String(n).length + later(); }
function string_param_75(n: string): any { return `${n}`.length + later(); }
function string_param_76(n: string): any { return String(n).slice(0, laterN()); }
function string_param_77(n: string): any { return String(n) === later(); }
function string_param_78(n: string): any { return String(n) < later(); }
function string_param_79(n: string): any { return `${n}` === `${later()}`; }
function string_param_80(n: string): any { return Number(n) * laterN() + laterN(); }
function string_param_81(n: string): any { return Symbol(n).toString() + later(); }
function string_param_82(n: string): any { return RegExp(n).source + later(); }
function string_param_83(n: string): any { return Array(3).fill(0).join(n) + later(); }
function string_param_84(n: string): any { return loop(() => { s = s + n + later(); }); }
function string_param_85(n: string): any { return loop(() => { s = s + String(n) + later(); }); }
function string_param_86(n: string): any { return loop(() => { s = s + `${n}` + later(); }); }
function string_param_87(n: string): any { return loop(() => { s = s + "[" + n + "]" + later(); }); }
function string_param_88(n: string): any { return loop(() => { s += n + later(); }); }
function string_param_89(n: string): any { return loop(() => { s += String(n) + later(); }); }
function string_param_90(n: string): any { return loop(() => { s += `${n}${later()}`; }); }
function string_param_91(n: string): any { return loop(() => { s += n; s += later(); }); }
function string_param_92(n: string): any { return loop(() => { s = s + n; s = s + later(); }); }
function string_param_93(n: string): any { return loop(() => { s = "a" + n + later(); }); }
function string_param_94(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + n + later(); return t; }
function string_param_95(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(n) + later(); return t; }
function string_param_96(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${n}` + later(); return t; }
function string_param_97(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + n + "]" + later(); return t; }
function string_param_98(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += n + later(); return t; }
function string_param_99(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += String(n) + later(); return t; }
function string_param_100(n: string): any { let t = "x"; for (let i = 0; i < two; i++) { t += n; t += later(); } return t; }
function string_param_101(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + n + later(); return t; }
function string_module_0(n: string): any { return "a" + String(mod_string) + later() + "b"; }
function string_module_1(n: string): any { return "a" + String(mod_string) + later(); }
function string_module_2(n: string): any { return String(mod_string) + later(); }
function string_module_3(n: string): any { return String(mod_string) + later() + "b"; }
function string_module_4(n: string): any { return later() + String(mod_string) + later() + "b"; }
function string_module_5(n: string): any { return "a" + `${mod_string}` + later() + "b"; }
function string_module_6(n: string): any { return `a${mod_string}${later()}b`; }
function string_module_7(n: string): any { return `${mod_string}:${later()}`; }
function string_module_8(n: string): any { return `${mod_string}${later()}`; }
function string_module_9(n: string): any { return `${mod_string}${mod_string}${later()}`; }
function string_module_10(n: string): any { return `a${String(mod_string)}${later()}`; }
function string_module_11(n: string): any { return "a" + mod_string + later() + "b"; }
function string_module_12(n: string): any { return "a" + mod_string + later(); }
function string_module_13(n: string): any { return mod_string + "a" + later(); }
function string_module_14(n: string): any { return mod_string + "a" + later() + "b"; }
function string_module_15(n: string): any { return later() + mod_string + later(); }
function string_module_16(n: string): any { return mod_string + mod_string + later(); }
function string_module_17(n: string): any { return (mod_string as any).toString() + later(); }
function string_module_18(n: string): any { return "a" + (mod_string as any).toString() + later() + "b"; }
function string_module_19(n: string): any { return `${(mod_string as any).toString()}${later()}`; }
function string_module_20(n: string): any { return Number(mod_string) + later(); }
function string_module_21(n: string): any { return "a" + Number(mod_string) + later() + "b"; }
function string_module_22(n: string): any { return `${Number(mod_string)}${later()}`; }
function string_module_23(n: string): any { return "a" + (+mod_string) + later() + "b"; }
function string_module_24(n: string): any { return "a" + (-mod_string) + later(); }
function string_module_25(n: string): any { return (mod_string * 2) + later(); }
function string_module_26(n: string): any { return "a" + mod_string * 2 + later() + "b"; }
function string_module_27(n: string): any { return "a" + (mod_string - 1) + later() + "b"; }
function string_module_28(n: string): any { return "a" + (mod_string | 0) + later() + "b"; }
function string_module_29(n: string): any { return "a" + mod_string ** 2 + later() + "b"; }
function string_module_30(n: string): any { return mod_string * laterN() - laterN(); }
function string_module_31(n: string): any { return mod_string - 1 - laterN(); }
function string_module_32(n: string): any { return mod_string * 2 + mod_string * laterN(); }
function string_module_33(n: string): any { return mod_string < laterN(); }
function string_module_34(n: string): any { return mod_string * 2 < laterN(); }
function string_module_35(n: string): any { return mod_string + laterN(); }
function string_module_36(n: string): any { return mod_string == later(); }
function string_module_37(n: string): any { return "a".concat(mod_string, later()); }
function string_module_38(n: string): any { return "a".concat(mod_string) + later(); }
function string_module_39(n: string): any { return "a".concat(String(mod_string), later()); }
function string_module_40(n: string): any { return "a".concat(`${mod_string}`, mod_string, later()); }
function string_module_41(n: string): any { return String(mod_string).concat(later()); }
function string_module_42(n: string): any { return "x".concat("a", mod_string, later(), mod_string, "b"); }
function string_module_43(n: string): any { return [mod_string, later()].join("-"); }
function string_module_44(n: string): any { return [mod_string].join("-") + later(); }
function string_module_45(n: string): any { return ["a", mod_string].join(later()); }
function string_module_46(n: string): any { return [mod_string, [mod_string, later()]].join(); }
function string_module_47(n: string): any { return "a" + [mod_string] + later() + "b"; }
function string_module_48(n: string): any { return `${[mod_string, 1]}${later()}`; }
function string_module_49(n: string): any { return parseInt(mod_string) + later(); }
function string_module_50(n: string): any { return parseFloat(mod_string) + later(); }
function string_module_51(n: string): any { return isNaN(mod_string) + later(); }
function string_module_52(n: string): any { return isFinite(mod_string) + later(); }
function string_module_53(n: string): any { return Math.max(mod_string, laterN()); }
function string_module_54(n: string): any { return Math.abs(mod_string) + later(); }
function string_module_55(n: string): any { return Math.floor(mod_string) + later(); }
function string_module_56(n: string): any { return Math.pow(mod_string, laterN()) + later(); }
function string_module_57(n: string): any { return "abcdefghijkl".slice(mod_string, laterN()); }
function string_module_58(n: string): any { return "abcdefghijkl".charAt(mod_string) + later(); }
function string_module_59(n: string): any { return "abcdefghijkl".indexOf(mod_string, laterN()); }
function string_module_60(n: string): any { return "abcdefghijkl".padEnd(mod_string, later()); }
function string_module_61(n: string): any { return "ab".repeat(mod_string) + later(); }
function string_module_62(n: string): any { return "a7b".replace("7", mod_string) + later(); }
function string_module_63(n: string): any { return "a7b".split(mod_string) + later(); }
function string_module_64(n: string): any { return "a7b".includes(mod_string) + later(); }
function string_module_65(n: string): any { return encodeURIComponent(mod_string) + later(); }
function string_module_66(n: string): any { return new String(mod_string) + later(); }
function string_module_67(n: string): any { return new Number(mod_string) + later(); }
function string_module_68(n: string): any { return String.raw`${mod_string}${later()}`; }
function string_module_69(n: string): any { return String.raw({ raw: ["a", "b", "c"] }, mod_string, later()); }
function string_module_70(n: string): any { return table[mod_string] + later(); }
function string_module_71(n: string): any { return (table[mod_string] = later()); }
function string_module_72(n: string): any { return (mod_string in table) + later(); }
function string_module_73(n: string): any { return (mod_string as any).length + later(); }
function string_module_74(n: string): any { return String(mod_string).length + later(); }
function string_module_75(n: string): any { return `${mod_string}`.length + later(); }
function string_module_76(n: string): any { return String(mod_string).slice(0, laterN()); }
function string_module_77(n: string): any { return String(mod_string) === later(); }
function string_module_78(n: string): any { return String(mod_string) < later(); }
function string_module_79(n: string): any { return `${mod_string}` === `${later()}`; }
function string_module_80(n: string): any { return Number(mod_string) * laterN() + laterN(); }
function string_module_81(n: string): any { return Symbol(mod_string).toString() + later(); }
function string_module_82(n: string): any { return RegExp(mod_string).source + later(); }
function string_module_83(n: string): any { return Array(3).fill(0).join(mod_string) + later(); }
function string_module_84(n: string): any { return loop(() => { s = s + mod_string + later(); }); }
function string_module_85(n: string): any { return loop(() => { s = s + String(mod_string) + later(); }); }
function string_module_86(n: string): any { return loop(() => { s = s + `${mod_string}` + later(); }); }
function string_module_87(n: string): any { return loop(() => { s = s + "[" + mod_string + "]" + later(); }); }
function string_module_88(n: string): any { return loop(() => { s += mod_string + later(); }); }
function string_module_89(n: string): any { return loop(() => { s += String(mod_string) + later(); }); }
function string_module_90(n: string): any { return loop(() => { s += `${mod_string}${later()}`; }); }
function string_module_91(n: string): any { return loop(() => { s += mod_string; s += later(); }); }
function string_module_92(n: string): any { return loop(() => { s = s + mod_string; s = s + later(); }); }
function string_module_93(n: string): any { return loop(() => { s = "a" + mod_string + later(); }); }
function string_module_94(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + mod_string + later(); return t; }
function string_module_95(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(mod_string) + later(); return t; }
function string_module_96(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${mod_string}` + later(); return t; }
function string_module_97(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + mod_string + "]" + later(); return t; }
function string_module_98(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += mod_string + later(); return t; }
function string_module_99(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += String(mod_string) + later(); return t; }
function string_module_100(n: string): any { let t = "x"; for (let i = 0; i < two; i++) { t += mod_string; t += later(); } return t; }
function string_module_101(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + mod_string + later(); return t; }
function string_element_0(n: string): any { return "a" + String(list_string[0]) + later() + "b"; }
function string_element_1(n: string): any { return "a" + String(list_string[0]) + later(); }
function string_element_2(n: string): any { return String(list_string[0]) + later(); }
function string_element_3(n: string): any { return String(list_string[0]) + later() + "b"; }
function string_element_4(n: string): any { return later() + String(list_string[0]) + later() + "b"; }
function string_element_5(n: string): any { return "a" + `${list_string[0]}` + later() + "b"; }
function string_element_6(n: string): any { return `a${list_string[0]}${later()}b`; }
function string_element_7(n: string): any { return `${list_string[0]}:${later()}`; }
function string_element_8(n: string): any { return `${list_string[0]}${later()}`; }
function string_element_9(n: string): any { return `${list_string[0]}${list_string[0]}${later()}`; }
function string_element_10(n: string): any { return `a${String(list_string[0])}${later()}`; }
function string_element_11(n: string): any { return "a" + list_string[0] + later() + "b"; }
function string_element_12(n: string): any { return "a" + list_string[0] + later(); }
function string_element_13(n: string): any { return list_string[0] + "a" + later(); }
function string_element_14(n: string): any { return list_string[0] + "a" + later() + "b"; }
function string_element_15(n: string): any { return later() + list_string[0] + later(); }
function string_element_16(n: string): any { return list_string[0] + list_string[0] + later(); }
function string_element_17(n: string): any { return (list_string[0] as any).toString() + later(); }
function string_element_18(n: string): any { return "a" + (list_string[0] as any).toString() + later() + "b"; }
function string_element_19(n: string): any { return `${(list_string[0] as any).toString()}${later()}`; }
function string_element_20(n: string): any { return Number(list_string[0]) + later(); }
function string_element_21(n: string): any { return "a" + Number(list_string[0]) + later() + "b"; }
function string_element_22(n: string): any { return `${Number(list_string[0])}${later()}`; }
function string_element_23(n: string): any { return "a" + (+list_string[0]) + later() + "b"; }
function string_element_24(n: string): any { return "a" + (-list_string[0]) + later(); }
function string_element_25(n: string): any { return (list_string[0] * 2) + later(); }
function string_element_26(n: string): any { return "a" + list_string[0] * 2 + later() + "b"; }
function string_element_27(n: string): any { return "a" + (list_string[0] - 1) + later() + "b"; }
function string_element_28(n: string): any { return "a" + (list_string[0] | 0) + later() + "b"; }
function string_element_29(n: string): any { return "a" + list_string[0] ** 2 + later() + "b"; }
function string_element_30(n: string): any { return list_string[0] * laterN() - laterN(); }
function string_element_31(n: string): any { return list_string[0] - 1 - laterN(); }
function string_element_32(n: string): any { return list_string[0] * 2 + list_string[0] * laterN(); }
function string_element_33(n: string): any { return list_string[0] < laterN(); }
function string_element_34(n: string): any { return list_string[0] * 2 < laterN(); }
function string_element_35(n: string): any { return list_string[0] + laterN(); }
function string_element_36(n: string): any { return list_string[0] == later(); }
function string_element_37(n: string): any { return "a".concat(list_string[0], later()); }
function string_element_38(n: string): any { return "a".concat(list_string[0]) + later(); }
function string_element_39(n: string): any { return "a".concat(String(list_string[0]), later()); }
function string_element_40(n: string): any { return "a".concat(`${list_string[0]}`, list_string[0], later()); }
function string_element_41(n: string): any { return String(list_string[0]).concat(later()); }
function string_element_42(n: string): any { return "x".concat("a", list_string[0], later(), list_string[0], "b"); }
function string_element_43(n: string): any { return [list_string[0], later()].join("-"); }
function string_element_44(n: string): any { return [list_string[0]].join("-") + later(); }
function string_element_45(n: string): any { return ["a", list_string[0]].join(later()); }
function string_element_46(n: string): any { return [list_string[0], [list_string[0], later()]].join(); }
function string_element_47(n: string): any { return "a" + [list_string[0]] + later() + "b"; }
function string_element_48(n: string): any { return `${[list_string[0], 1]}${later()}`; }
function string_element_49(n: string): any { return parseInt(list_string[0]) + later(); }
function string_element_50(n: string): any { return parseFloat(list_string[0]) + later(); }
function string_element_51(n: string): any { return isNaN(list_string[0]) + later(); }
function string_element_52(n: string): any { return isFinite(list_string[0]) + later(); }
function string_element_53(n: string): any { return Math.max(list_string[0], laterN()); }
function string_element_54(n: string): any { return Math.abs(list_string[0]) + later(); }
function string_element_55(n: string): any { return Math.floor(list_string[0]) + later(); }
function string_element_56(n: string): any { return Math.pow(list_string[0], laterN()) + later(); }
function string_element_57(n: string): any { return "abcdefghijkl".slice(list_string[0], laterN()); }
function string_element_58(n: string): any { return "abcdefghijkl".charAt(list_string[0]) + later(); }
function string_element_59(n: string): any { return "abcdefghijkl".indexOf(list_string[0], laterN()); }
function string_element_60(n: string): any { return "abcdefghijkl".padEnd(list_string[0], later()); }
function string_element_61(n: string): any { return "ab".repeat(list_string[0]) + later(); }
function string_element_62(n: string): any { return "a7b".replace("7", list_string[0]) + later(); }
function string_element_63(n: string): any { return "a7b".split(list_string[0]) + later(); }
function string_element_64(n: string): any { return "a7b".includes(list_string[0]) + later(); }
function string_element_65(n: string): any { return encodeURIComponent(list_string[0]) + later(); }
function string_element_66(n: string): any { return new String(list_string[0]) + later(); }
function string_element_67(n: string): any { return new Number(list_string[0]) + later(); }
function string_element_68(n: string): any { return String.raw`${list_string[0]}${later()}`; }
function string_element_69(n: string): any { return String.raw({ raw: ["a", "b", "c"] }, list_string[0], later()); }
function string_element_70(n: string): any { return table[list_string[0]] + later(); }
function string_element_71(n: string): any { return (table[list_string[0]] = later()); }
function string_element_72(n: string): any { return (list_string[0] in table) + later(); }
function string_element_73(n: string): any { return (list_string[0] as any).length + later(); }
function string_element_74(n: string): any { return String(list_string[0]).length + later(); }
function string_element_75(n: string): any { return `${list_string[0]}`.length + later(); }
function string_element_76(n: string): any { return String(list_string[0]).slice(0, laterN()); }
function string_element_77(n: string): any { return String(list_string[0]) === later(); }
function string_element_78(n: string): any { return String(list_string[0]) < later(); }
function string_element_79(n: string): any { return `${list_string[0]}` === `${later()}`; }
function string_element_80(n: string): any { return Number(list_string[0]) * laterN() + laterN(); }
function string_element_81(n: string): any { return Symbol(list_string[0]).toString() + later(); }
function string_element_82(n: string): any { return RegExp(list_string[0]).source + later(); }
function string_element_83(n: string): any { return Array(3).fill(0).join(list_string[0]) + later(); }
function string_element_84(n: string): any { return loop(() => { s = s + list_string[0] + later(); }); }
function string_element_85(n: string): any { return loop(() => { s = s + String(list_string[0]) + later(); }); }
function string_element_86(n: string): any { return loop(() => { s = s + `${list_string[0]}` + later(); }); }
function string_element_87(n: string): any { return loop(() => { s = s + "[" + list_string[0] + "]" + later(); }); }
function string_element_88(n: string): any { return loop(() => { s += list_string[0] + later(); }); }
function string_element_89(n: string): any { return loop(() => { s += String(list_string[0]) + later(); }); }
function string_element_90(n: string): any { return loop(() => { s += `${list_string[0]}${later()}`; }); }
function string_element_91(n: string): any { return loop(() => { s += list_string[0]; s += later(); }); }
function string_element_92(n: string): any { return loop(() => { s = s + list_string[0]; s = s + later(); }); }
function string_element_93(n: string): any { return loop(() => { s = "a" + list_string[0] + later(); }); }
function string_element_94(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + list_string[0] + later(); return t; }
function string_element_95(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(list_string[0]) + later(); return t; }
function string_element_96(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${list_string[0]}` + later(); return t; }
function string_element_97(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + list_string[0] + "]" + later(); return t; }
function string_element_98(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += list_string[0] + later(); return t; }
function string_element_99(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += String(list_string[0]) + later(); return t; }
function string_element_100(n: string): any { let t = "x"; for (let i = 0; i < two; i++) { t += list_string[0]; t += later(); } return t; }
function string_element_101(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + list_string[0] + later(); return t; }
function string_field_0(n: string): any { return "a" + String(rec_string.f) + later() + "b"; }
function string_field_1(n: string): any { return "a" + String(rec_string.f) + later(); }
function string_field_2(n: string): any { return String(rec_string.f) + later(); }
function string_field_3(n: string): any { return String(rec_string.f) + later() + "b"; }
function string_field_4(n: string): any { return later() + String(rec_string.f) + later() + "b"; }
function string_field_5(n: string): any { return "a" + `${rec_string.f}` + later() + "b"; }
function string_field_6(n: string): any { return `a${rec_string.f}${later()}b`; }
function string_field_7(n: string): any { return `${rec_string.f}:${later()}`; }
function string_field_8(n: string): any { return `${rec_string.f}${later()}`; }
function string_field_9(n: string): any { return `${rec_string.f}${rec_string.f}${later()}`; }
function string_field_10(n: string): any { return `a${String(rec_string.f)}${later()}`; }
function string_field_11(n: string): any { return "a" + rec_string.f + later() + "b"; }
function string_field_12(n: string): any { return "a" + rec_string.f + later(); }
function string_field_13(n: string): any { return rec_string.f + "a" + later(); }
function string_field_14(n: string): any { return rec_string.f + "a" + later() + "b"; }
function string_field_15(n: string): any { return later() + rec_string.f + later(); }
function string_field_16(n: string): any { return rec_string.f + rec_string.f + later(); }
function string_field_17(n: string): any { return (rec_string.f as any).toString() + later(); }
function string_field_18(n: string): any { return "a" + (rec_string.f as any).toString() + later() + "b"; }
function string_field_19(n: string): any { return `${(rec_string.f as any).toString()}${later()}`; }
function string_field_20(n: string): any { return Number(rec_string.f) + later(); }
function string_field_21(n: string): any { return "a" + Number(rec_string.f) + later() + "b"; }
function string_field_22(n: string): any { return `${Number(rec_string.f)}${later()}`; }
function string_field_23(n: string): any { return "a" + (+rec_string.f) + later() + "b"; }
function string_field_24(n: string): any { return "a" + (-rec_string.f) + later(); }
function string_field_25(n: string): any { return (rec_string.f * 2) + later(); }
function string_field_26(n: string): any { return "a" + rec_string.f * 2 + later() + "b"; }
function string_field_27(n: string): any { return "a" + (rec_string.f - 1) + later() + "b"; }
function string_field_28(n: string): any { return "a" + (rec_string.f | 0) + later() + "b"; }
function string_field_29(n: string): any { return "a" + rec_string.f ** 2 + later() + "b"; }
function string_field_30(n: string): any { return rec_string.f * laterN() - laterN(); }
function string_field_31(n: string): any { return rec_string.f - 1 - laterN(); }
function string_field_32(n: string): any { return rec_string.f * 2 + rec_string.f * laterN(); }
function string_field_33(n: string): any { return rec_string.f < laterN(); }
function string_field_34(n: string): any { return rec_string.f * 2 < laterN(); }
function string_field_35(n: string): any { return rec_string.f + laterN(); }
function string_field_36(n: string): any { return rec_string.f == later(); }
function string_field_37(n: string): any { return "a".concat(rec_string.f, later()); }
function string_field_38(n: string): any { return "a".concat(rec_string.f) + later(); }
function string_field_39(n: string): any { return "a".concat(String(rec_string.f), later()); }
function string_field_40(n: string): any { return "a".concat(`${rec_string.f}`, rec_string.f, later()); }
function string_field_41(n: string): any { return String(rec_string.f).concat(later()); }
function string_field_42(n: string): any { return "x".concat("a", rec_string.f, later(), rec_string.f, "b"); }
function string_field_43(n: string): any { return [rec_string.f, later()].join("-"); }
function string_field_44(n: string): any { return [rec_string.f].join("-") + later(); }
function string_field_45(n: string): any { return ["a", rec_string.f].join(later()); }
function string_field_46(n: string): any { return [rec_string.f, [rec_string.f, later()]].join(); }
function string_field_47(n: string): any { return "a" + [rec_string.f] + later() + "b"; }
function string_field_48(n: string): any { return `${[rec_string.f, 1]}${later()}`; }
function string_field_49(n: string): any { return parseInt(rec_string.f) + later(); }
function string_field_50(n: string): any { return parseFloat(rec_string.f) + later(); }
function string_field_51(n: string): any { return isNaN(rec_string.f) + later(); }
function string_field_52(n: string): any { return isFinite(rec_string.f) + later(); }
function string_field_53(n: string): any { return Math.max(rec_string.f, laterN()); }
function string_field_54(n: string): any { return Math.abs(rec_string.f) + later(); }
function string_field_55(n: string): any { return Math.floor(rec_string.f) + later(); }
function string_field_56(n: string): any { return Math.pow(rec_string.f, laterN()) + later(); }
function string_field_57(n: string): any { return "abcdefghijkl".slice(rec_string.f, laterN()); }
function string_field_58(n: string): any { return "abcdefghijkl".charAt(rec_string.f) + later(); }
function string_field_59(n: string): any { return "abcdefghijkl".indexOf(rec_string.f, laterN()); }
function string_field_60(n: string): any { return "abcdefghijkl".padEnd(rec_string.f, later()); }
function string_field_61(n: string): any { return "ab".repeat(rec_string.f) + later(); }
function string_field_62(n: string): any { return "a7b".replace("7", rec_string.f) + later(); }
function string_field_63(n: string): any { return "a7b".split(rec_string.f) + later(); }
function string_field_64(n: string): any { return "a7b".includes(rec_string.f) + later(); }
function string_field_65(n: string): any { return encodeURIComponent(rec_string.f) + later(); }
function string_field_66(n: string): any { return new String(rec_string.f) + later(); }
function string_field_67(n: string): any { return new Number(rec_string.f) + later(); }
function string_field_68(n: string): any { return String.raw`${rec_string.f}${later()}`; }
function string_field_69(n: string): any { return String.raw({ raw: ["a", "b", "c"] }, rec_string.f, later()); }
function string_field_70(n: string): any { return table[rec_string.f] + later(); }
function string_field_71(n: string): any { return (table[rec_string.f] = later()); }
function string_field_72(n: string): any { return (rec_string.f in table) + later(); }
function string_field_73(n: string): any { return (rec_string.f as any).length + later(); }
function string_field_74(n: string): any { return String(rec_string.f).length + later(); }
function string_field_75(n: string): any { return `${rec_string.f}`.length + later(); }
function string_field_76(n: string): any { return String(rec_string.f).slice(0, laterN()); }
function string_field_77(n: string): any { return String(rec_string.f) === later(); }
function string_field_78(n: string): any { return String(rec_string.f) < later(); }
function string_field_79(n: string): any { return `${rec_string.f}` === `${later()}`; }
function string_field_80(n: string): any { return Number(rec_string.f) * laterN() + laterN(); }
function string_field_81(n: string): any { return Symbol(rec_string.f).toString() + later(); }
function string_field_82(n: string): any { return RegExp(rec_string.f).source + later(); }
function string_field_83(n: string): any { return Array(3).fill(0).join(rec_string.f) + later(); }
function string_field_84(n: string): any { return loop(() => { s = s + rec_string.f + later(); }); }
function string_field_85(n: string): any { return loop(() => { s = s + String(rec_string.f) + later(); }); }
function string_field_86(n: string): any { return loop(() => { s = s + `${rec_string.f}` + later(); }); }
function string_field_87(n: string): any { return loop(() => { s = s + "[" + rec_string.f + "]" + later(); }); }
function string_field_88(n: string): any { return loop(() => { s += rec_string.f + later(); }); }
function string_field_89(n: string): any { return loop(() => { s += String(rec_string.f) + later(); }); }
function string_field_90(n: string): any { return loop(() => { s += `${rec_string.f}${later()}`; }); }
function string_field_91(n: string): any { return loop(() => { s += rec_string.f; s += later(); }); }
function string_field_92(n: string): any { return loop(() => { s = s + rec_string.f; s = s + later(); }); }
function string_field_93(n: string): any { return loop(() => { s = "a" + rec_string.f + later(); }); }
function string_field_94(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + rec_string.f + later(); return t; }
function string_field_95(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(rec_string.f) + later(); return t; }
function string_field_96(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${rec_string.f}` + later(); return t; }
function string_field_97(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + rec_string.f + "]" + later(); return t; }
function string_field_98(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += rec_string.f + later(); return t; }
function string_field_99(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += String(rec_string.f) + later(); return t; }
function string_field_100(n: string): any { let t = "x"; for (let i = 0; i < two; i++) { t += rec_string.f; t += later(); } return t; }
function string_field_101(n: string): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + rec_string.f + later(); return t; }
function string_local_0(n: string): any { const m: string = n; return "a" + String(m) + later() + "b"; }
function string_local_1(n: string): any { const m: string = n; return "a" + String(m) + later(); }
function string_local_2(n: string): any { const m: string = n; return String(m) + later(); }
function string_local_3(n: string): any { const m: string = n; return String(m) + later() + "b"; }
function string_local_4(n: string): any { const m: string = n; return later() + String(m) + later() + "b"; }
function string_local_5(n: string): any { const m: string = n; return "a" + `${m}` + later() + "b"; }
function string_local_6(n: string): any { const m: string = n; return `a${m}${later()}b`; }
function string_local_7(n: string): any { const m: string = n; return `${m}:${later()}`; }
function string_local_8(n: string): any { const m: string = n; return `${m}${later()}`; }
function string_local_9(n: string): any { const m: string = n; return `${m}${m}${later()}`; }
function string_local_10(n: string): any { const m: string = n; return `a${String(m)}${later()}`; }
function string_local_11(n: string): any { const m: string = n; return "a" + m + later() + "b"; }
function string_local_12(n: string): any { const m: string = n; return "a" + m + later(); }
function string_local_13(n: string): any { const m: string = n; return m + "a" + later(); }
function string_local_14(n: string): any { const m: string = n; return m + "a" + later() + "b"; }
function string_local_15(n: string): any { const m: string = n; return later() + m + later(); }
function string_local_16(n: string): any { const m: string = n; return m + m + later(); }
function string_local_17(n: string): any { const m: string = n; return (m as any).toString() + later(); }
function string_local_18(n: string): any { const m: string = n; return "a" + (m as any).toString() + later() + "b"; }
function string_local_19(n: string): any { const m: string = n; return `${(m as any).toString()}${later()}`; }
function string_local_20(n: string): any { const m: string = n; return Number(m) + later(); }
function string_local_21(n: string): any { const m: string = n; return "a" + Number(m) + later() + "b"; }
function string_local_22(n: string): any { const m: string = n; return `${Number(m)}${later()}`; }
function string_local_23(n: string): any { const m: string = n; return "a" + (+m) + later() + "b"; }
function string_local_24(n: string): any { const m: string = n; return "a" + (-m) + later(); }
function string_local_25(n: string): any { const m: string = n; return (m * 2) + later(); }
function string_local_26(n: string): any { const m: string = n; return "a" + m * 2 + later() + "b"; }
function string_local_27(n: string): any { const m: string = n; return "a" + (m - 1) + later() + "b"; }
function string_local_28(n: string): any { const m: string = n; return "a" + (m | 0) + later() + "b"; }
function string_local_29(n: string): any { const m: string = n; return "a" + m ** 2 + later() + "b"; }
function string_local_30(n: string): any { const m: string = n; return m * laterN() - laterN(); }
function string_local_31(n: string): any { const m: string = n; return m - 1 - laterN(); }
function string_local_32(n: string): any { const m: string = n; return m * 2 + m * laterN(); }
function string_local_33(n: string): any { const m: string = n; return m < laterN(); }
function string_local_34(n: string): any { const m: string = n; return m * 2 < laterN(); }
function string_local_35(n: string): any { const m: string = n; return m + laterN(); }
function string_local_36(n: string): any { const m: string = n; return m == later(); }
function string_local_37(n: string): any { const m: string = n; return "a".concat(m, later()); }
function string_local_38(n: string): any { const m: string = n; return "a".concat(m) + later(); }
function string_local_39(n: string): any { const m: string = n; return "a".concat(String(m), later()); }
function string_local_40(n: string): any { const m: string = n; return "a".concat(`${m}`, m, later()); }
function string_local_41(n: string): any { const m: string = n; return String(m).concat(later()); }
function string_local_42(n: string): any { const m: string = n; return "x".concat("a", m, later(), m, "b"); }
function string_local_43(n: string): any { const m: string = n; return [m, later()].join("-"); }
function string_local_44(n: string): any { const m: string = n; return [m].join("-") + later(); }
function string_local_45(n: string): any { const m: string = n; return ["a", m].join(later()); }
function string_local_46(n: string): any { const m: string = n; return [m, [m, later()]].join(); }
function string_local_47(n: string): any { const m: string = n; return "a" + [m] + later() + "b"; }
function string_local_48(n: string): any { const m: string = n; return `${[m, 1]}${later()}`; }
function string_local_49(n: string): any { const m: string = n; return parseInt(m) + later(); }
function string_local_50(n: string): any { const m: string = n; return parseFloat(m) + later(); }
function string_local_51(n: string): any { const m: string = n; return isNaN(m) + later(); }
function string_local_52(n: string): any { const m: string = n; return isFinite(m) + later(); }
function string_local_53(n: string): any { const m: string = n; return Math.max(m, laterN()); }
function string_local_54(n: string): any { const m: string = n; return Math.abs(m) + later(); }
function string_local_55(n: string): any { const m: string = n; return Math.floor(m) + later(); }
function string_local_56(n: string): any { const m: string = n; return Math.pow(m, laterN()) + later(); }
function string_local_57(n: string): any { const m: string = n; return "abcdefghijkl".slice(m, laterN()); }
function string_local_58(n: string): any { const m: string = n; return "abcdefghijkl".charAt(m) + later(); }
function string_local_59(n: string): any { const m: string = n; return "abcdefghijkl".indexOf(m, laterN()); }
function string_local_60(n: string): any { const m: string = n; return "abcdefghijkl".padEnd(m, later()); }
function string_local_61(n: string): any { const m: string = n; return "ab".repeat(m) + later(); }
function string_local_62(n: string): any { const m: string = n; return "a7b".replace("7", m) + later(); }
function string_local_63(n: string): any { const m: string = n; return "a7b".split(m) + later(); }
function string_local_64(n: string): any { const m: string = n; return "a7b".includes(m) + later(); }
function string_local_65(n: string): any { const m: string = n; return encodeURIComponent(m) + later(); }
function string_local_66(n: string): any { const m: string = n; return new String(m) + later(); }
function string_local_67(n: string): any { const m: string = n; return new Number(m) + later(); }
function string_local_68(n: string): any { const m: string = n; return String.raw`${m}${later()}`; }
function string_local_69(n: string): any { const m: string = n; return String.raw({ raw: ["a", "b", "c"] }, m, later()); }
function string_local_70(n: string): any { const m: string = n; return table[m] + later(); }
function string_local_71(n: string): any { const m: string = n; return (table[m] = later()); }
function string_local_72(n: string): any { const m: string = n; return (m in table) + later(); }
function string_local_73(n: string): any { const m: string = n; return (m as any).length + later(); }
function string_local_74(n: string): any { const m: string = n; return String(m).length + later(); }
function string_local_75(n: string): any { const m: string = n; return `${m}`.length + later(); }
function string_local_76(n: string): any { const m: string = n; return String(m).slice(0, laterN()); }
function string_local_77(n: string): any { const m: string = n; return String(m) === later(); }
function string_local_78(n: string): any { const m: string = n; return String(m) < later(); }
function string_local_79(n: string): any { const m: string = n; return `${m}` === `${later()}`; }
function string_local_80(n: string): any { const m: string = n; return Number(m) * laterN() + laterN(); }
function string_local_81(n: string): any { const m: string = n; return Symbol(m).toString() + later(); }
function string_local_82(n: string): any { const m: string = n; return RegExp(m).source + later(); }
function string_local_83(n: string): any { const m: string = n; return Array(3).fill(0).join(m) + later(); }
function string_local_84(n: string): any { const m: string = n; return loop(() => { s = s + m + later(); }); }
function string_local_85(n: string): any { const m: string = n; return loop(() => { s = s + String(m) + later(); }); }
function string_local_86(n: string): any { const m: string = n; return loop(() => { s = s + `${m}` + later(); }); }
function string_local_87(n: string): any { const m: string = n; return loop(() => { s = s + "[" + m + "]" + later(); }); }
function string_local_88(n: string): any { const m: string = n; return loop(() => { s += m + later(); }); }
function string_local_89(n: string): any { const m: string = n; return loop(() => { s += String(m) + later(); }); }
function string_local_90(n: string): any { const m: string = n; return loop(() => { s += `${m}${later()}`; }); }
function string_local_91(n: string): any { const m: string = n; return loop(() => { s += m; s += later(); }); }
function string_local_92(n: string): any { const m: string = n; return loop(() => { s = s + m; s = s + later(); }); }
function string_local_93(n: string): any { const m: string = n; return loop(() => { s = "a" + m + later(); }); }
function string_local_94(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t = t + m + later(); return t; }
function string_local_95(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t = t + String(m) + later(); return t; }
function string_local_96(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t = t + `${m}` + later(); return t; }
function string_local_97(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + m + "]" + later(); return t; }
function string_local_98(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t += m + later(); return t; }
function string_local_99(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t += String(m) + later(); return t; }
function string_local_100(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) { t += m; t += later(); } return t; }
function string_local_101(n: string): any { const m: string = n; let t = "x"; for (let i = 0; i < two; i++) t += "a" + m + later(); return t; }
function boolean_param_0(n: boolean): any { return "a" + String(n) + later() + "b"; }
function boolean_param_1(n: boolean): any { return "a" + String(n) + later(); }
function boolean_param_2(n: boolean): any { return String(n) + later(); }
function boolean_param_3(n: boolean): any { return String(n) + later() + "b"; }
function boolean_param_4(n: boolean): any { return later() + String(n) + later() + "b"; }
function boolean_param_5(n: boolean): any { return "a" + `${n}` + later() + "b"; }
function boolean_param_6(n: boolean): any { return `a${n}${later()}b`; }
function boolean_param_7(n: boolean): any { return `${n}:${later()}`; }
function boolean_param_8(n: boolean): any { return `${n}${later()}`; }
function boolean_param_9(n: boolean): any { return `${n}${n}${later()}`; }
function boolean_param_10(n: boolean): any { return `a${String(n)}${later()}`; }
function boolean_param_11(n: boolean): any { return "a" + n + later() + "b"; }
function boolean_param_12(n: boolean): any { return "a" + n + later(); }
function boolean_param_13(n: boolean): any { return n + "a" + later(); }
function boolean_param_14(n: boolean): any { return n + "a" + later() + "b"; }
function boolean_param_15(n: boolean): any { return later() + n + later(); }
function boolean_param_16(n: boolean): any { return n + n + later(); }
function boolean_param_17(n: boolean): any { return (n as any).toString() + later(); }
function boolean_param_18(n: boolean): any { return "a" + (n as any).toString() + later() + "b"; }
function boolean_param_19(n: boolean): any { return `${(n as any).toString()}${later()}`; }
function boolean_param_20(n: boolean): any { return Number(n) + later(); }
function boolean_param_21(n: boolean): any { return "a" + Number(n) + later() + "b"; }
function boolean_param_22(n: boolean): any { return `${Number(n)}${later()}`; }
function boolean_param_23(n: boolean): any { return "a" + (+n) + later() + "b"; }
function boolean_param_24(n: boolean): any { return "a" + (-n) + later(); }
function boolean_param_25(n: boolean): any { return (n * 2) + later(); }
function boolean_param_26(n: boolean): any { return "a" + n * 2 + later() + "b"; }
function boolean_param_27(n: boolean): any { return "a" + (n - 1) + later() + "b"; }
function boolean_param_28(n: boolean): any { return "a" + (n | 0) + later() + "b"; }
function boolean_param_29(n: boolean): any { return "a" + n ** 2 + later() + "b"; }
function boolean_param_30(n: boolean): any { return n * laterN() - laterN(); }
function boolean_param_31(n: boolean): any { return n - 1 - laterN(); }
function boolean_param_32(n: boolean): any { return n * 2 + n * laterN(); }
function boolean_param_33(n: boolean): any { return n < laterN(); }
function boolean_param_34(n: boolean): any { return n * 2 < laterN(); }
function boolean_param_35(n: boolean): any { return n + laterN(); }
function boolean_param_36(n: boolean): any { return n == later(); }
function boolean_param_37(n: boolean): any { return "a".concat(n, later()); }
function boolean_param_38(n: boolean): any { return "a".concat(n) + later(); }
function boolean_param_39(n: boolean): any { return "a".concat(String(n), later()); }
function boolean_param_40(n: boolean): any { return "a".concat(`${n}`, n, later()); }
function boolean_param_41(n: boolean): any { return String(n).concat(later()); }
function boolean_param_42(n: boolean): any { return "x".concat("a", n, later(), n, "b"); }
function boolean_param_43(n: boolean): any { return [n, later()].join("-"); }
function boolean_param_44(n: boolean): any { return [n].join("-") + later(); }
function boolean_param_45(n: boolean): any { return ["a", n].join(later()); }
function boolean_param_46(n: boolean): any { return [n, [n, later()]].join(); }
function boolean_param_47(n: boolean): any { return "a" + [n] + later() + "b"; }
function boolean_param_48(n: boolean): any { return `${[n, 1]}${later()}`; }
function boolean_param_49(n: boolean): any { return parseInt(n) + later(); }
function boolean_param_50(n: boolean): any { return parseFloat(n) + later(); }
function boolean_param_51(n: boolean): any { return isNaN(n) + later(); }
function boolean_param_52(n: boolean): any { return isFinite(n) + later(); }
function boolean_param_53(n: boolean): any { return Math.max(n, laterN()); }
function boolean_param_54(n: boolean): any { return Math.abs(n) + later(); }
function boolean_param_55(n: boolean): any { return Math.floor(n) + later(); }
function boolean_param_56(n: boolean): any { return Math.pow(n, laterN()) + later(); }
function boolean_param_57(n: boolean): any { return "abcdefghijkl".slice(n, laterN()); }
function boolean_param_58(n: boolean): any { return "abcdefghijkl".charAt(n) + later(); }
function boolean_param_59(n: boolean): any { return "abcdefghijkl".indexOf(n, laterN()); }
function boolean_param_60(n: boolean): any { return "abcdefghijkl".padEnd(n, later()); }
function boolean_param_61(n: boolean): any { return "ab".repeat(n) + later(); }
function boolean_param_62(n: boolean): any { return "a7b".replace("7", n) + later(); }
function boolean_param_63(n: boolean): any { return "a7b".split(n) + later(); }
function boolean_param_64(n: boolean): any { return "a7b".includes(n) + later(); }
function boolean_param_65(n: boolean): any { return encodeURIComponent(n) + later(); }
function boolean_param_66(n: boolean): any { return new String(n) + later(); }
function boolean_param_67(n: boolean): any { return new Number(n) + later(); }
function boolean_param_68(n: boolean): any { return String.raw`${n}${later()}`; }
function boolean_param_69(n: boolean): any { return String.raw({ raw: ["a", "b", "c"] }, n, later()); }
function boolean_param_70(n: boolean): any { return table[n] + later(); }
function boolean_param_71(n: boolean): any { return (table[n] = later()); }
function boolean_param_72(n: boolean): any { return (n in table) + later(); }
function boolean_param_73(n: boolean): any { return (n as any).length + later(); }
function boolean_param_74(n: boolean): any { return String(n).length + later(); }
function boolean_param_75(n: boolean): any { return `${n}`.length + later(); }
function boolean_param_76(n: boolean): any { return String(n).slice(0, laterN()); }
function boolean_param_77(n: boolean): any { return String(n) === later(); }
function boolean_param_78(n: boolean): any { return String(n) < later(); }
function boolean_param_79(n: boolean): any { return `${n}` === `${later()}`; }
function boolean_param_80(n: boolean): any { return Number(n) * laterN() + laterN(); }
function boolean_param_81(n: boolean): any { return Symbol(n).toString() + later(); }
function boolean_param_82(n: boolean): any { return RegExp(n).source + later(); }
function boolean_param_83(n: boolean): any { return Array(3).fill(0).join(n) + later(); }
function boolean_param_84(n: boolean): any { return loop(() => { s = s + n + later(); }); }
function boolean_param_85(n: boolean): any { return loop(() => { s = s + String(n) + later(); }); }
function boolean_param_86(n: boolean): any { return loop(() => { s = s + `${n}` + later(); }); }
function boolean_param_87(n: boolean): any { return loop(() => { s = s + "[" + n + "]" + later(); }); }
function boolean_param_88(n: boolean): any { return loop(() => { s += n + later(); }); }
function boolean_param_89(n: boolean): any { return loop(() => { s += String(n) + later(); }); }
function boolean_param_90(n: boolean): any { return loop(() => { s += `${n}${later()}`; }); }
function boolean_param_91(n: boolean): any { return loop(() => { s += n; s += later(); }); }
function boolean_param_92(n: boolean): any { return loop(() => { s = s + n; s = s + later(); }); }
function boolean_param_93(n: boolean): any { return loop(() => { s = "a" + n + later(); }); }
function boolean_param_94(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + n + later(); return t; }
function boolean_param_95(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(n) + later(); return t; }
function boolean_param_96(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${n}` + later(); return t; }
function boolean_param_97(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + n + "]" + later(); return t; }
function boolean_param_98(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += n + later(); return t; }
function boolean_param_99(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += String(n) + later(); return t; }
function boolean_param_100(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) { t += n; t += later(); } return t; }
function boolean_param_101(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + n + later(); return t; }
function boolean_module_0(n: boolean): any { return "a" + String(mod_boolean) + later() + "b"; }
function boolean_module_1(n: boolean): any { return "a" + String(mod_boolean) + later(); }
function boolean_module_2(n: boolean): any { return String(mod_boolean) + later(); }
function boolean_module_3(n: boolean): any { return String(mod_boolean) + later() + "b"; }
function boolean_module_4(n: boolean): any { return later() + String(mod_boolean) + later() + "b"; }
function boolean_module_5(n: boolean): any { return "a" + `${mod_boolean}` + later() + "b"; }
function boolean_module_6(n: boolean): any { return `a${mod_boolean}${later()}b`; }
function boolean_module_7(n: boolean): any { return `${mod_boolean}:${later()}`; }
function boolean_module_8(n: boolean): any { return `${mod_boolean}${later()}`; }
function boolean_module_9(n: boolean): any { return `${mod_boolean}${mod_boolean}${later()}`; }
function boolean_module_10(n: boolean): any { return `a${String(mod_boolean)}${later()}`; }
function boolean_module_11(n: boolean): any { return "a" + mod_boolean + later() + "b"; }
function boolean_module_12(n: boolean): any { return "a" + mod_boolean + later(); }
function boolean_module_13(n: boolean): any { return mod_boolean + "a" + later(); }
function boolean_module_14(n: boolean): any { return mod_boolean + "a" + later() + "b"; }
function boolean_module_15(n: boolean): any { return later() + mod_boolean + later(); }
function boolean_module_16(n: boolean): any { return mod_boolean + mod_boolean + later(); }
function boolean_module_17(n: boolean): any { return (mod_boolean as any).toString() + later(); }
function boolean_module_18(n: boolean): any { return "a" + (mod_boolean as any).toString() + later() + "b"; }
function boolean_module_19(n: boolean): any { return `${(mod_boolean as any).toString()}${later()}`; }
function boolean_module_20(n: boolean): any { return Number(mod_boolean) + later(); }
function boolean_module_21(n: boolean): any { return "a" + Number(mod_boolean) + later() + "b"; }
function boolean_module_22(n: boolean): any { return `${Number(mod_boolean)}${later()}`; }
function boolean_module_23(n: boolean): any { return "a" + (+mod_boolean) + later() + "b"; }
function boolean_module_24(n: boolean): any { return "a" + (-mod_boolean) + later(); }
function boolean_module_25(n: boolean): any { return (mod_boolean * 2) + later(); }
function boolean_module_26(n: boolean): any { return "a" + mod_boolean * 2 + later() + "b"; }
function boolean_module_27(n: boolean): any { return "a" + (mod_boolean - 1) + later() + "b"; }
function boolean_module_28(n: boolean): any { return "a" + (mod_boolean | 0) + later() + "b"; }
function boolean_module_29(n: boolean): any { return "a" + mod_boolean ** 2 + later() + "b"; }
function boolean_module_30(n: boolean): any { return mod_boolean * laterN() - laterN(); }
function boolean_module_31(n: boolean): any { return mod_boolean - 1 - laterN(); }
function boolean_module_32(n: boolean): any { return mod_boolean * 2 + mod_boolean * laterN(); }
function boolean_module_33(n: boolean): any { return mod_boolean < laterN(); }
function boolean_module_34(n: boolean): any { return mod_boolean * 2 < laterN(); }
function boolean_module_35(n: boolean): any { return mod_boolean + laterN(); }
function boolean_module_36(n: boolean): any { return mod_boolean == later(); }
function boolean_module_37(n: boolean): any { return "a".concat(mod_boolean, later()); }
function boolean_module_38(n: boolean): any { return "a".concat(mod_boolean) + later(); }
function boolean_module_39(n: boolean): any { return "a".concat(String(mod_boolean), later()); }
function boolean_module_40(n: boolean): any { return "a".concat(`${mod_boolean}`, mod_boolean, later()); }
function boolean_module_41(n: boolean): any { return String(mod_boolean).concat(later()); }
function boolean_module_42(n: boolean): any { return "x".concat("a", mod_boolean, later(), mod_boolean, "b"); }
function boolean_module_43(n: boolean): any { return [mod_boolean, later()].join("-"); }
function boolean_module_44(n: boolean): any { return [mod_boolean].join("-") + later(); }
function boolean_module_45(n: boolean): any { return ["a", mod_boolean].join(later()); }
function boolean_module_46(n: boolean): any { return [mod_boolean, [mod_boolean, later()]].join(); }
function boolean_module_47(n: boolean): any { return "a" + [mod_boolean] + later() + "b"; }
function boolean_module_48(n: boolean): any { return `${[mod_boolean, 1]}${later()}`; }
function boolean_module_49(n: boolean): any { return parseInt(mod_boolean) + later(); }
function boolean_module_50(n: boolean): any { return parseFloat(mod_boolean) + later(); }
function boolean_module_51(n: boolean): any { return isNaN(mod_boolean) + later(); }
function boolean_module_52(n: boolean): any { return isFinite(mod_boolean) + later(); }
function boolean_module_53(n: boolean): any { return Math.max(mod_boolean, laterN()); }
function boolean_module_54(n: boolean): any { return Math.abs(mod_boolean) + later(); }
function boolean_module_55(n: boolean): any { return Math.floor(mod_boolean) + later(); }
function boolean_module_56(n: boolean): any { return Math.pow(mod_boolean, laterN()) + later(); }
function boolean_module_57(n: boolean): any { return "abcdefghijkl".slice(mod_boolean, laterN()); }
function boolean_module_58(n: boolean): any { return "abcdefghijkl".charAt(mod_boolean) + later(); }
function boolean_module_59(n: boolean): any { return "abcdefghijkl".indexOf(mod_boolean, laterN()); }
function boolean_module_60(n: boolean): any { return "abcdefghijkl".padEnd(mod_boolean, later()); }
function boolean_module_61(n: boolean): any { return "ab".repeat(mod_boolean) + later(); }
function boolean_module_62(n: boolean): any { return "a7b".replace("7", mod_boolean) + later(); }
function boolean_module_63(n: boolean): any { return "a7b".split(mod_boolean) + later(); }
function boolean_module_64(n: boolean): any { return "a7b".includes(mod_boolean) + later(); }
function boolean_module_65(n: boolean): any { return encodeURIComponent(mod_boolean) + later(); }
function boolean_module_66(n: boolean): any { return new String(mod_boolean) + later(); }
function boolean_module_67(n: boolean): any { return new Number(mod_boolean) + later(); }
function boolean_module_68(n: boolean): any { return String.raw`${mod_boolean}${later()}`; }
function boolean_module_69(n: boolean): any { return String.raw({ raw: ["a", "b", "c"] }, mod_boolean, later()); }
function boolean_module_70(n: boolean): any { return table[mod_boolean] + later(); }
function boolean_module_71(n: boolean): any { return (table[mod_boolean] = later()); }
function boolean_module_72(n: boolean): any { return (mod_boolean in table) + later(); }
function boolean_module_73(n: boolean): any { return (mod_boolean as any).length + later(); }
function boolean_module_74(n: boolean): any { return String(mod_boolean).length + later(); }
function boolean_module_75(n: boolean): any { return `${mod_boolean}`.length + later(); }
function boolean_module_76(n: boolean): any { return String(mod_boolean).slice(0, laterN()); }
function boolean_module_77(n: boolean): any { return String(mod_boolean) === later(); }
function boolean_module_78(n: boolean): any { return String(mod_boolean) < later(); }
function boolean_module_79(n: boolean): any { return `${mod_boolean}` === `${later()}`; }
function boolean_module_80(n: boolean): any { return Number(mod_boolean) * laterN() + laterN(); }
function boolean_module_81(n: boolean): any { return Symbol(mod_boolean).toString() + later(); }
function boolean_module_82(n: boolean): any { return RegExp(mod_boolean).source + later(); }
function boolean_module_83(n: boolean): any { return Array(3).fill(0).join(mod_boolean) + later(); }
function boolean_module_84(n: boolean): any { return loop(() => { s = s + mod_boolean + later(); }); }
function boolean_module_85(n: boolean): any { return loop(() => { s = s + String(mod_boolean) + later(); }); }
function boolean_module_86(n: boolean): any { return loop(() => { s = s + `${mod_boolean}` + later(); }); }
function boolean_module_87(n: boolean): any { return loop(() => { s = s + "[" + mod_boolean + "]" + later(); }); }
function boolean_module_88(n: boolean): any { return loop(() => { s += mod_boolean + later(); }); }
function boolean_module_89(n: boolean): any { return loop(() => { s += String(mod_boolean) + later(); }); }
function boolean_module_90(n: boolean): any { return loop(() => { s += `${mod_boolean}${later()}`; }); }
function boolean_module_91(n: boolean): any { return loop(() => { s += mod_boolean; s += later(); }); }
function boolean_module_92(n: boolean): any { return loop(() => { s = s + mod_boolean; s = s + later(); }); }
function boolean_module_93(n: boolean): any { return loop(() => { s = "a" + mod_boolean + later(); }); }
function boolean_module_94(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + mod_boolean + later(); return t; }
function boolean_module_95(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(mod_boolean) + later(); return t; }
function boolean_module_96(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${mod_boolean}` + later(); return t; }
function boolean_module_97(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + mod_boolean + "]" + later(); return t; }
function boolean_module_98(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += mod_boolean + later(); return t; }
function boolean_module_99(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += String(mod_boolean) + later(); return t; }
function boolean_module_100(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) { t += mod_boolean; t += later(); } return t; }
function boolean_module_101(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + mod_boolean + later(); return t; }
function boolean_element_0(n: boolean): any { return "a" + String(list_boolean[0]) + later() + "b"; }
function boolean_element_1(n: boolean): any { return "a" + String(list_boolean[0]) + later(); }
function boolean_element_2(n: boolean): any { return String(list_boolean[0]) + later(); }
function boolean_element_3(n: boolean): any { return String(list_boolean[0]) + later() + "b"; }
function boolean_element_4(n: boolean): any { return later() + String(list_boolean[0]) + later() + "b"; }
function boolean_element_5(n: boolean): any { return "a" + `${list_boolean[0]}` + later() + "b"; }
function boolean_element_6(n: boolean): any { return `a${list_boolean[0]}${later()}b`; }
function boolean_element_7(n: boolean): any { return `${list_boolean[0]}:${later()}`; }
function boolean_element_8(n: boolean): any { return `${list_boolean[0]}${later()}`; }
function boolean_element_9(n: boolean): any { return `${list_boolean[0]}${list_boolean[0]}${later()}`; }
function boolean_element_10(n: boolean): any { return `a${String(list_boolean[0])}${later()}`; }
function boolean_element_11(n: boolean): any { return "a" + list_boolean[0] + later() + "b"; }
function boolean_element_12(n: boolean): any { return "a" + list_boolean[0] + later(); }
function boolean_element_13(n: boolean): any { return list_boolean[0] + "a" + later(); }
function boolean_element_14(n: boolean): any { return list_boolean[0] + "a" + later() + "b"; }
function boolean_element_15(n: boolean): any { return later() + list_boolean[0] + later(); }
function boolean_element_16(n: boolean): any { return list_boolean[0] + list_boolean[0] + later(); }
function boolean_element_17(n: boolean): any { return (list_boolean[0] as any).toString() + later(); }
function boolean_element_18(n: boolean): any { return "a" + (list_boolean[0] as any).toString() + later() + "b"; }
function boolean_element_19(n: boolean): any { return `${(list_boolean[0] as any).toString()}${later()}`; }
function boolean_element_20(n: boolean): any { return Number(list_boolean[0]) + later(); }
function boolean_element_21(n: boolean): any { return "a" + Number(list_boolean[0]) + later() + "b"; }
function boolean_element_22(n: boolean): any { return `${Number(list_boolean[0])}${later()}`; }
function boolean_element_23(n: boolean): any { return "a" + (+list_boolean[0]) + later() + "b"; }
function boolean_element_24(n: boolean): any { return "a" + (-list_boolean[0]) + later(); }
function boolean_element_25(n: boolean): any { return (list_boolean[0] * 2) + later(); }
function boolean_element_26(n: boolean): any { return "a" + list_boolean[0] * 2 + later() + "b"; }
function boolean_element_27(n: boolean): any { return "a" + (list_boolean[0] - 1) + later() + "b"; }
function boolean_element_28(n: boolean): any { return "a" + (list_boolean[0] | 0) + later() + "b"; }
function boolean_element_29(n: boolean): any { return "a" + list_boolean[0] ** 2 + later() + "b"; }
function boolean_element_30(n: boolean): any { return list_boolean[0] * laterN() - laterN(); }
function boolean_element_31(n: boolean): any { return list_boolean[0] - 1 - laterN(); }
function boolean_element_32(n: boolean): any { return list_boolean[0] * 2 + list_boolean[0] * laterN(); }
function boolean_element_33(n: boolean): any { return list_boolean[0] < laterN(); }
function boolean_element_34(n: boolean): any { return list_boolean[0] * 2 < laterN(); }
function boolean_element_35(n: boolean): any { return list_boolean[0] + laterN(); }
function boolean_element_36(n: boolean): any { return list_boolean[0] == later(); }
function boolean_element_37(n: boolean): any { return "a".concat(list_boolean[0], later()); }
function boolean_element_38(n: boolean): any { return "a".concat(list_boolean[0]) + later(); }
function boolean_element_39(n: boolean): any { return "a".concat(String(list_boolean[0]), later()); }
function boolean_element_40(n: boolean): any { return "a".concat(`${list_boolean[0]}`, list_boolean[0], later()); }
function boolean_element_41(n: boolean): any { return String(list_boolean[0]).concat(later()); }
function boolean_element_42(n: boolean): any { return "x".concat("a", list_boolean[0], later(), list_boolean[0], "b"); }
function boolean_element_43(n: boolean): any { return [list_boolean[0], later()].join("-"); }
function boolean_element_44(n: boolean): any { return [list_boolean[0]].join("-") + later(); }
function boolean_element_45(n: boolean): any { return ["a", list_boolean[0]].join(later()); }
function boolean_element_46(n: boolean): any { return [list_boolean[0], [list_boolean[0], later()]].join(); }
function boolean_element_47(n: boolean): any { return "a" + [list_boolean[0]] + later() + "b"; }
function boolean_element_48(n: boolean): any { return `${[list_boolean[0], 1]}${later()}`; }
function boolean_element_49(n: boolean): any { return parseInt(list_boolean[0]) + later(); }
function boolean_element_50(n: boolean): any { return parseFloat(list_boolean[0]) + later(); }
function boolean_element_51(n: boolean): any { return isNaN(list_boolean[0]) + later(); }
function boolean_element_52(n: boolean): any { return isFinite(list_boolean[0]) + later(); }
function boolean_element_53(n: boolean): any { return Math.max(list_boolean[0], laterN()); }
function boolean_element_54(n: boolean): any { return Math.abs(list_boolean[0]) + later(); }
function boolean_element_55(n: boolean): any { return Math.floor(list_boolean[0]) + later(); }
function boolean_element_56(n: boolean): any { return Math.pow(list_boolean[0], laterN()) + later(); }
function boolean_element_57(n: boolean): any { return "abcdefghijkl".slice(list_boolean[0], laterN()); }
function boolean_element_58(n: boolean): any { return "abcdefghijkl".charAt(list_boolean[0]) + later(); }
function boolean_element_59(n: boolean): any { return "abcdefghijkl".indexOf(list_boolean[0], laterN()); }
function boolean_element_60(n: boolean): any { return "abcdefghijkl".padEnd(list_boolean[0], later()); }
function boolean_element_61(n: boolean): any { return "ab".repeat(list_boolean[0]) + later(); }
function boolean_element_62(n: boolean): any { return "a7b".replace("7", list_boolean[0]) + later(); }
function boolean_element_63(n: boolean): any { return "a7b".split(list_boolean[0]) + later(); }
function boolean_element_64(n: boolean): any { return "a7b".includes(list_boolean[0]) + later(); }
function boolean_element_65(n: boolean): any { return encodeURIComponent(list_boolean[0]) + later(); }
function boolean_element_66(n: boolean): any { return new String(list_boolean[0]) + later(); }
function boolean_element_67(n: boolean): any { return new Number(list_boolean[0]) + later(); }
function boolean_element_68(n: boolean): any { return String.raw`${list_boolean[0]}${later()}`; }
function boolean_element_69(n: boolean): any { return String.raw({ raw: ["a", "b", "c"] }, list_boolean[0], later()); }
function boolean_element_70(n: boolean): any { return table[list_boolean[0]] + later(); }
function boolean_element_71(n: boolean): any { return (table[list_boolean[0]] = later()); }
function boolean_element_72(n: boolean): any { return (list_boolean[0] in table) + later(); }
function boolean_element_73(n: boolean): any { return (list_boolean[0] as any).length + later(); }
function boolean_element_74(n: boolean): any { return String(list_boolean[0]).length + later(); }
function boolean_element_75(n: boolean): any { return `${list_boolean[0]}`.length + later(); }
function boolean_element_76(n: boolean): any { return String(list_boolean[0]).slice(0, laterN()); }
function boolean_element_77(n: boolean): any { return String(list_boolean[0]) === later(); }
function boolean_element_78(n: boolean): any { return String(list_boolean[0]) < later(); }
function boolean_element_79(n: boolean): any { return `${list_boolean[0]}` === `${later()}`; }
function boolean_element_80(n: boolean): any { return Number(list_boolean[0]) * laterN() + laterN(); }
function boolean_element_81(n: boolean): any { return Symbol(list_boolean[0]).toString() + later(); }
function boolean_element_82(n: boolean): any { return RegExp(list_boolean[0]).source + later(); }
function boolean_element_83(n: boolean): any { return Array(3).fill(0).join(list_boolean[0]) + later(); }
function boolean_element_84(n: boolean): any { return loop(() => { s = s + list_boolean[0] + later(); }); }
function boolean_element_85(n: boolean): any { return loop(() => { s = s + String(list_boolean[0]) + later(); }); }
function boolean_element_86(n: boolean): any { return loop(() => { s = s + `${list_boolean[0]}` + later(); }); }
function boolean_element_87(n: boolean): any { return loop(() => { s = s + "[" + list_boolean[0] + "]" + later(); }); }
function boolean_element_88(n: boolean): any { return loop(() => { s += list_boolean[0] + later(); }); }
function boolean_element_89(n: boolean): any { return loop(() => { s += String(list_boolean[0]) + later(); }); }
function boolean_element_90(n: boolean): any { return loop(() => { s += `${list_boolean[0]}${later()}`; }); }
function boolean_element_91(n: boolean): any { return loop(() => { s += list_boolean[0]; s += later(); }); }
function boolean_element_92(n: boolean): any { return loop(() => { s = s + list_boolean[0]; s = s + later(); }); }
function boolean_element_93(n: boolean): any { return loop(() => { s = "a" + list_boolean[0] + later(); }); }
function boolean_element_94(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + list_boolean[0] + later(); return t; }
function boolean_element_95(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(list_boolean[0]) + later(); return t; }
function boolean_element_96(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${list_boolean[0]}` + later(); return t; }
function boolean_element_97(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + list_boolean[0] + "]" + later(); return t; }
function boolean_element_98(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += list_boolean[0] + later(); return t; }
function boolean_element_99(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += String(list_boolean[0]) + later(); return t; }
function boolean_element_100(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) { t += list_boolean[0]; t += later(); } return t; }
function boolean_element_101(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + list_boolean[0] + later(); return t; }
function boolean_field_0(n: boolean): any { return "a" + String(rec_boolean.f) + later() + "b"; }
function boolean_field_1(n: boolean): any { return "a" + String(rec_boolean.f) + later(); }
function boolean_field_2(n: boolean): any { return String(rec_boolean.f) + later(); }
function boolean_field_3(n: boolean): any { return String(rec_boolean.f) + later() + "b"; }
function boolean_field_4(n: boolean): any { return later() + String(rec_boolean.f) + later() + "b"; }
function boolean_field_5(n: boolean): any { return "a" + `${rec_boolean.f}` + later() + "b"; }
function boolean_field_6(n: boolean): any { return `a${rec_boolean.f}${later()}b`; }
function boolean_field_7(n: boolean): any { return `${rec_boolean.f}:${later()}`; }
function boolean_field_8(n: boolean): any { return `${rec_boolean.f}${later()}`; }
function boolean_field_9(n: boolean): any { return `${rec_boolean.f}${rec_boolean.f}${later()}`; }
function boolean_field_10(n: boolean): any { return `a${String(rec_boolean.f)}${later()}`; }
function boolean_field_11(n: boolean): any { return "a" + rec_boolean.f + later() + "b"; }
function boolean_field_12(n: boolean): any { return "a" + rec_boolean.f + later(); }
function boolean_field_13(n: boolean): any { return rec_boolean.f + "a" + later(); }
function boolean_field_14(n: boolean): any { return rec_boolean.f + "a" + later() + "b"; }
function boolean_field_15(n: boolean): any { return later() + rec_boolean.f + later(); }
function boolean_field_16(n: boolean): any { return rec_boolean.f + rec_boolean.f + later(); }
function boolean_field_17(n: boolean): any { return (rec_boolean.f as any).toString() + later(); }
function boolean_field_18(n: boolean): any { return "a" + (rec_boolean.f as any).toString() + later() + "b"; }
function boolean_field_19(n: boolean): any { return `${(rec_boolean.f as any).toString()}${later()}`; }
function boolean_field_20(n: boolean): any { return Number(rec_boolean.f) + later(); }
function boolean_field_21(n: boolean): any { return "a" + Number(rec_boolean.f) + later() + "b"; }
function boolean_field_22(n: boolean): any { return `${Number(rec_boolean.f)}${later()}`; }
function boolean_field_23(n: boolean): any { return "a" + (+rec_boolean.f) + later() + "b"; }
function boolean_field_24(n: boolean): any { return "a" + (-rec_boolean.f) + later(); }
function boolean_field_25(n: boolean): any { return (rec_boolean.f * 2) + later(); }
function boolean_field_26(n: boolean): any { return "a" + rec_boolean.f * 2 + later() + "b"; }
function boolean_field_27(n: boolean): any { return "a" + (rec_boolean.f - 1) + later() + "b"; }
function boolean_field_28(n: boolean): any { return "a" + (rec_boolean.f | 0) + later() + "b"; }
function boolean_field_29(n: boolean): any { return "a" + rec_boolean.f ** 2 + later() + "b"; }
function boolean_field_30(n: boolean): any { return rec_boolean.f * laterN() - laterN(); }
function boolean_field_31(n: boolean): any { return rec_boolean.f - 1 - laterN(); }
function boolean_field_32(n: boolean): any { return rec_boolean.f * 2 + rec_boolean.f * laterN(); }
function boolean_field_33(n: boolean): any { return rec_boolean.f < laterN(); }
function boolean_field_34(n: boolean): any { return rec_boolean.f * 2 < laterN(); }
function boolean_field_35(n: boolean): any { return rec_boolean.f + laterN(); }
function boolean_field_36(n: boolean): any { return rec_boolean.f == later(); }
function boolean_field_37(n: boolean): any { return "a".concat(rec_boolean.f, later()); }
function boolean_field_38(n: boolean): any { return "a".concat(rec_boolean.f) + later(); }
function boolean_field_39(n: boolean): any { return "a".concat(String(rec_boolean.f), later()); }
function boolean_field_40(n: boolean): any { return "a".concat(`${rec_boolean.f}`, rec_boolean.f, later()); }
function boolean_field_41(n: boolean): any { return String(rec_boolean.f).concat(later()); }
function boolean_field_42(n: boolean): any { return "x".concat("a", rec_boolean.f, later(), rec_boolean.f, "b"); }
function boolean_field_43(n: boolean): any { return [rec_boolean.f, later()].join("-"); }
function boolean_field_44(n: boolean): any { return [rec_boolean.f].join("-") + later(); }
function boolean_field_45(n: boolean): any { return ["a", rec_boolean.f].join(later()); }
function boolean_field_46(n: boolean): any { return [rec_boolean.f, [rec_boolean.f, later()]].join(); }
function boolean_field_47(n: boolean): any { return "a" + [rec_boolean.f] + later() + "b"; }
function boolean_field_48(n: boolean): any { return `${[rec_boolean.f, 1]}${later()}`; }
function boolean_field_49(n: boolean): any { return parseInt(rec_boolean.f) + later(); }
function boolean_field_50(n: boolean): any { return parseFloat(rec_boolean.f) + later(); }
function boolean_field_51(n: boolean): any { return isNaN(rec_boolean.f) + later(); }
function boolean_field_52(n: boolean): any { return isFinite(rec_boolean.f) + later(); }
function boolean_field_53(n: boolean): any { return Math.max(rec_boolean.f, laterN()); }
function boolean_field_54(n: boolean): any { return Math.abs(rec_boolean.f) + later(); }
function boolean_field_55(n: boolean): any { return Math.floor(rec_boolean.f) + later(); }
function boolean_field_56(n: boolean): any { return Math.pow(rec_boolean.f, laterN()) + later(); }
function boolean_field_57(n: boolean): any { return "abcdefghijkl".slice(rec_boolean.f, laterN()); }
function boolean_field_58(n: boolean): any { return "abcdefghijkl".charAt(rec_boolean.f) + later(); }
function boolean_field_59(n: boolean): any { return "abcdefghijkl".indexOf(rec_boolean.f, laterN()); }
function boolean_field_60(n: boolean): any { return "abcdefghijkl".padEnd(rec_boolean.f, later()); }
function boolean_field_61(n: boolean): any { return "ab".repeat(rec_boolean.f) + later(); }
function boolean_field_62(n: boolean): any { return "a7b".replace("7", rec_boolean.f) + later(); }
function boolean_field_63(n: boolean): any { return "a7b".split(rec_boolean.f) + later(); }
function boolean_field_64(n: boolean): any { return "a7b".includes(rec_boolean.f) + later(); }
function boolean_field_65(n: boolean): any { return encodeURIComponent(rec_boolean.f) + later(); }
function boolean_field_66(n: boolean): any { return new String(rec_boolean.f) + later(); }
function boolean_field_67(n: boolean): any { return new Number(rec_boolean.f) + later(); }
function boolean_field_68(n: boolean): any { return String.raw`${rec_boolean.f}${later()}`; }
function boolean_field_69(n: boolean): any { return String.raw({ raw: ["a", "b", "c"] }, rec_boolean.f, later()); }
function boolean_field_70(n: boolean): any { return table[rec_boolean.f] + later(); }
function boolean_field_71(n: boolean): any { return (table[rec_boolean.f] = later()); }
function boolean_field_72(n: boolean): any { return (rec_boolean.f in table) + later(); }
function boolean_field_73(n: boolean): any { return (rec_boolean.f as any).length + later(); }
function boolean_field_74(n: boolean): any { return String(rec_boolean.f).length + later(); }
function boolean_field_75(n: boolean): any { return `${rec_boolean.f}`.length + later(); }
function boolean_field_76(n: boolean): any { return String(rec_boolean.f).slice(0, laterN()); }
function boolean_field_77(n: boolean): any { return String(rec_boolean.f) === later(); }
function boolean_field_78(n: boolean): any { return String(rec_boolean.f) < later(); }
function boolean_field_79(n: boolean): any { return `${rec_boolean.f}` === `${later()}`; }
function boolean_field_80(n: boolean): any { return Number(rec_boolean.f) * laterN() + laterN(); }
function boolean_field_81(n: boolean): any { return Symbol(rec_boolean.f).toString() + later(); }
function boolean_field_82(n: boolean): any { return RegExp(rec_boolean.f).source + later(); }
function boolean_field_83(n: boolean): any { return Array(3).fill(0).join(rec_boolean.f) + later(); }
function boolean_field_84(n: boolean): any { return loop(() => { s = s + rec_boolean.f + later(); }); }
function boolean_field_85(n: boolean): any { return loop(() => { s = s + String(rec_boolean.f) + later(); }); }
function boolean_field_86(n: boolean): any { return loop(() => { s = s + `${rec_boolean.f}` + later(); }); }
function boolean_field_87(n: boolean): any { return loop(() => { s = s + "[" + rec_boolean.f + "]" + later(); }); }
function boolean_field_88(n: boolean): any { return loop(() => { s += rec_boolean.f + later(); }); }
function boolean_field_89(n: boolean): any { return loop(() => { s += String(rec_boolean.f) + later(); }); }
function boolean_field_90(n: boolean): any { return loop(() => { s += `${rec_boolean.f}${later()}`; }); }
function boolean_field_91(n: boolean): any { return loop(() => { s += rec_boolean.f; s += later(); }); }
function boolean_field_92(n: boolean): any { return loop(() => { s = s + rec_boolean.f; s = s + later(); }); }
function boolean_field_93(n: boolean): any { return loop(() => { s = "a" + rec_boolean.f + later(); }); }
function boolean_field_94(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + rec_boolean.f + later(); return t; }
function boolean_field_95(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(rec_boolean.f) + later(); return t; }
function boolean_field_96(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${rec_boolean.f}` + later(); return t; }
function boolean_field_97(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + rec_boolean.f + "]" + later(); return t; }
function boolean_field_98(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += rec_boolean.f + later(); return t; }
function boolean_field_99(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += String(rec_boolean.f) + later(); return t; }
function boolean_field_100(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) { t += rec_boolean.f; t += later(); } return t; }
function boolean_field_101(n: boolean): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + rec_boolean.f + later(); return t; }
function boolean_local_0(n: boolean): any { const m: boolean = n; return "a" + String(m) + later() + "b"; }
function boolean_local_1(n: boolean): any { const m: boolean = n; return "a" + String(m) + later(); }
function boolean_local_2(n: boolean): any { const m: boolean = n; return String(m) + later(); }
function boolean_local_3(n: boolean): any { const m: boolean = n; return String(m) + later() + "b"; }
function boolean_local_4(n: boolean): any { const m: boolean = n; return later() + String(m) + later() + "b"; }
function boolean_local_5(n: boolean): any { const m: boolean = n; return "a" + `${m}` + later() + "b"; }
function boolean_local_6(n: boolean): any { const m: boolean = n; return `a${m}${later()}b`; }
function boolean_local_7(n: boolean): any { const m: boolean = n; return `${m}:${later()}`; }
function boolean_local_8(n: boolean): any { const m: boolean = n; return `${m}${later()}`; }
function boolean_local_9(n: boolean): any { const m: boolean = n; return `${m}${m}${later()}`; }
function boolean_local_10(n: boolean): any { const m: boolean = n; return `a${String(m)}${later()}`; }
function boolean_local_11(n: boolean): any { const m: boolean = n; return "a" + m + later() + "b"; }
function boolean_local_12(n: boolean): any { const m: boolean = n; return "a" + m + later(); }
function boolean_local_13(n: boolean): any { const m: boolean = n; return m + "a" + later(); }
function boolean_local_14(n: boolean): any { const m: boolean = n; return m + "a" + later() + "b"; }
function boolean_local_15(n: boolean): any { const m: boolean = n; return later() + m + later(); }
function boolean_local_16(n: boolean): any { const m: boolean = n; return m + m + later(); }
function boolean_local_17(n: boolean): any { const m: boolean = n; return (m as any).toString() + later(); }
function boolean_local_18(n: boolean): any { const m: boolean = n; return "a" + (m as any).toString() + later() + "b"; }
function boolean_local_19(n: boolean): any { const m: boolean = n; return `${(m as any).toString()}${later()}`; }
function boolean_local_20(n: boolean): any { const m: boolean = n; return Number(m) + later(); }
function boolean_local_21(n: boolean): any { const m: boolean = n; return "a" + Number(m) + later() + "b"; }
function boolean_local_22(n: boolean): any { const m: boolean = n; return `${Number(m)}${later()}`; }
function boolean_local_23(n: boolean): any { const m: boolean = n; return "a" + (+m) + later() + "b"; }
function boolean_local_24(n: boolean): any { const m: boolean = n; return "a" + (-m) + later(); }
function boolean_local_25(n: boolean): any { const m: boolean = n; return (m * 2) + later(); }
function boolean_local_26(n: boolean): any { const m: boolean = n; return "a" + m * 2 + later() + "b"; }
function boolean_local_27(n: boolean): any { const m: boolean = n; return "a" + (m - 1) + later() + "b"; }
function boolean_local_28(n: boolean): any { const m: boolean = n; return "a" + (m | 0) + later() + "b"; }
function boolean_local_29(n: boolean): any { const m: boolean = n; return "a" + m ** 2 + later() + "b"; }
function boolean_local_30(n: boolean): any { const m: boolean = n; return m * laterN() - laterN(); }
function boolean_local_31(n: boolean): any { const m: boolean = n; return m - 1 - laterN(); }
function boolean_local_32(n: boolean): any { const m: boolean = n; return m * 2 + m * laterN(); }
function boolean_local_33(n: boolean): any { const m: boolean = n; return m < laterN(); }
function boolean_local_34(n: boolean): any { const m: boolean = n; return m * 2 < laterN(); }
function boolean_local_35(n: boolean): any { const m: boolean = n; return m + laterN(); }
function boolean_local_36(n: boolean): any { const m: boolean = n; return m == later(); }
function boolean_local_37(n: boolean): any { const m: boolean = n; return "a".concat(m, later()); }
function boolean_local_38(n: boolean): any { const m: boolean = n; return "a".concat(m) + later(); }
function boolean_local_39(n: boolean): any { const m: boolean = n; return "a".concat(String(m), later()); }
function boolean_local_40(n: boolean): any { const m: boolean = n; return "a".concat(`${m}`, m, later()); }
function boolean_local_41(n: boolean): any { const m: boolean = n; return String(m).concat(later()); }
function boolean_local_42(n: boolean): any { const m: boolean = n; return "x".concat("a", m, later(), m, "b"); }
function boolean_local_43(n: boolean): any { const m: boolean = n; return [m, later()].join("-"); }
function boolean_local_44(n: boolean): any { const m: boolean = n; return [m].join("-") + later(); }
function boolean_local_45(n: boolean): any { const m: boolean = n; return ["a", m].join(later()); }
function boolean_local_46(n: boolean): any { const m: boolean = n; return [m, [m, later()]].join(); }
function boolean_local_47(n: boolean): any { const m: boolean = n; return "a" + [m] + later() + "b"; }
function boolean_local_48(n: boolean): any { const m: boolean = n; return `${[m, 1]}${later()}`; }
function boolean_local_49(n: boolean): any { const m: boolean = n; return parseInt(m) + later(); }
function boolean_local_50(n: boolean): any { const m: boolean = n; return parseFloat(m) + later(); }
function boolean_local_51(n: boolean): any { const m: boolean = n; return isNaN(m) + later(); }
function boolean_local_52(n: boolean): any { const m: boolean = n; return isFinite(m) + later(); }
function boolean_local_53(n: boolean): any { const m: boolean = n; return Math.max(m, laterN()); }
function boolean_local_54(n: boolean): any { const m: boolean = n; return Math.abs(m) + later(); }
function boolean_local_55(n: boolean): any { const m: boolean = n; return Math.floor(m) + later(); }
function boolean_local_56(n: boolean): any { const m: boolean = n; return Math.pow(m, laterN()) + later(); }
function boolean_local_57(n: boolean): any { const m: boolean = n; return "abcdefghijkl".slice(m, laterN()); }
function boolean_local_58(n: boolean): any { const m: boolean = n; return "abcdefghijkl".charAt(m) + later(); }
function boolean_local_59(n: boolean): any { const m: boolean = n; return "abcdefghijkl".indexOf(m, laterN()); }
function boolean_local_60(n: boolean): any { const m: boolean = n; return "abcdefghijkl".padEnd(m, later()); }
function boolean_local_61(n: boolean): any { const m: boolean = n; return "ab".repeat(m) + later(); }
function boolean_local_62(n: boolean): any { const m: boolean = n; return "a7b".replace("7", m) + later(); }
function boolean_local_63(n: boolean): any { const m: boolean = n; return "a7b".split(m) + later(); }
function boolean_local_64(n: boolean): any { const m: boolean = n; return "a7b".includes(m) + later(); }
function boolean_local_65(n: boolean): any { const m: boolean = n; return encodeURIComponent(m) + later(); }
function boolean_local_66(n: boolean): any { const m: boolean = n; return new String(m) + later(); }
function boolean_local_67(n: boolean): any { const m: boolean = n; return new Number(m) + later(); }
function boolean_local_68(n: boolean): any { const m: boolean = n; return String.raw`${m}${later()}`; }
function boolean_local_69(n: boolean): any { const m: boolean = n; return String.raw({ raw: ["a", "b", "c"] }, m, later()); }
function boolean_local_70(n: boolean): any { const m: boolean = n; return table[m] + later(); }
function boolean_local_71(n: boolean): any { const m: boolean = n; return (table[m] = later()); }
function boolean_local_72(n: boolean): any { const m: boolean = n; return (m in table) + later(); }
function boolean_local_73(n: boolean): any { const m: boolean = n; return (m as any).length + later(); }
function boolean_local_74(n: boolean): any { const m: boolean = n; return String(m).length + later(); }
function boolean_local_75(n: boolean): any { const m: boolean = n; return `${m}`.length + later(); }
function boolean_local_76(n: boolean): any { const m: boolean = n; return String(m).slice(0, laterN()); }
function boolean_local_77(n: boolean): any { const m: boolean = n; return String(m) === later(); }
function boolean_local_78(n: boolean): any { const m: boolean = n; return String(m) < later(); }
function boolean_local_79(n: boolean): any { const m: boolean = n; return `${m}` === `${later()}`; }
function boolean_local_80(n: boolean): any { const m: boolean = n; return Number(m) * laterN() + laterN(); }
function boolean_local_81(n: boolean): any { const m: boolean = n; return Symbol(m).toString() + later(); }
function boolean_local_82(n: boolean): any { const m: boolean = n; return RegExp(m).source + later(); }
function boolean_local_83(n: boolean): any { const m: boolean = n; return Array(3).fill(0).join(m) + later(); }
function boolean_local_84(n: boolean): any { const m: boolean = n; return loop(() => { s = s + m + later(); }); }
function boolean_local_85(n: boolean): any { const m: boolean = n; return loop(() => { s = s + String(m) + later(); }); }
function boolean_local_86(n: boolean): any { const m: boolean = n; return loop(() => { s = s + `${m}` + later(); }); }
function boolean_local_87(n: boolean): any { const m: boolean = n; return loop(() => { s = s + "[" + m + "]" + later(); }); }
function boolean_local_88(n: boolean): any { const m: boolean = n; return loop(() => { s += m + later(); }); }
function boolean_local_89(n: boolean): any { const m: boolean = n; return loop(() => { s += String(m) + later(); }); }
function boolean_local_90(n: boolean): any { const m: boolean = n; return loop(() => { s += `${m}${later()}`; }); }
function boolean_local_91(n: boolean): any { const m: boolean = n; return loop(() => { s += m; s += later(); }); }
function boolean_local_92(n: boolean): any { const m: boolean = n; return loop(() => { s = s + m; s = s + later(); }); }
function boolean_local_93(n: boolean): any { const m: boolean = n; return loop(() => { s = "a" + m + later(); }); }
function boolean_local_94(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t = t + m + later(); return t; }
function boolean_local_95(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t = t + String(m) + later(); return t; }
function boolean_local_96(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t = t + `${m}` + later(); return t; }
function boolean_local_97(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + m + "]" + later(); return t; }
function boolean_local_98(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t += m + later(); return t; }
function boolean_local_99(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t += String(m) + later(); return t; }
function boolean_local_100(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) { t += m; t += later(); } return t; }
function boolean_local_101(n: boolean): any { const m: boolean = n; let t = "x"; for (let i = 0; i < two; i++) t += "a" + m + later(); return t; }
function any_param_0(n: any): any { return "a" + String(n) + later() + "b"; }
function any_param_1(n: any): any { return "a" + String(n) + later(); }
function any_param_2(n: any): any { return String(n) + later(); }
function any_param_3(n: any): any { return String(n) + later() + "b"; }
function any_param_4(n: any): any { return later() + String(n) + later() + "b"; }
function any_param_5(n: any): any { return "a" + `${n}` + later() + "b"; }
function any_param_6(n: any): any { return `a${n}${later()}b`; }
function any_param_7(n: any): any { return `${n}:${later()}`; }
function any_param_8(n: any): any { return `${n}${later()}`; }
function any_param_9(n: any): any { return `${n}${n}${later()}`; }
function any_param_10(n: any): any { return `a${String(n)}${later()}`; }
function any_param_11(n: any): any { return "a" + n + later() + "b"; }
function any_param_12(n: any): any { return "a" + n + later(); }
function any_param_13(n: any): any { return n + "a" + later(); }
function any_param_14(n: any): any { return n + "a" + later() + "b"; }
function any_param_15(n: any): any { return later() + n + later(); }
function any_param_16(n: any): any { return n + n + later(); }
function any_param_17(n: any): any { return (n as any).toString() + later(); }
function any_param_18(n: any): any { return "a" + (n as any).toString() + later() + "b"; }
function any_param_19(n: any): any { return `${(n as any).toString()}${later()}`; }
function any_param_20(n: any): any { return Number(n) + later(); }
function any_param_21(n: any): any { return "a" + Number(n) + later() + "b"; }
function any_param_22(n: any): any { return `${Number(n)}${later()}`; }
function any_param_23(n: any): any { return "a" + (+n) + later() + "b"; }
function any_param_24(n: any): any { return "a" + (-n) + later(); }
function any_param_25(n: any): any { return (n * 2) + later(); }
function any_param_26(n: any): any { return "a" + n * 2 + later() + "b"; }
function any_param_27(n: any): any { return "a" + (n - 1) + later() + "b"; }
function any_param_28(n: any): any { return "a" + (n | 0) + later() + "b"; }
function any_param_29(n: any): any { return "a" + n ** 2 + later() + "b"; }
function any_param_30(n: any): any { return n * laterN() - laterN(); }
function any_param_31(n: any): any { return n - 1 - laterN(); }
function any_param_32(n: any): any { return n * 2 + n * laterN(); }
function any_param_33(n: any): any { return n < laterN(); }
function any_param_34(n: any): any { return n * 2 < laterN(); }
function any_param_35(n: any): any { return n + laterN(); }
function any_param_36(n: any): any { return n == later(); }
function any_param_37(n: any): any { return "a".concat(n, later()); }
function any_param_38(n: any): any { return "a".concat(n) + later(); }
function any_param_39(n: any): any { return "a".concat(String(n), later()); }
function any_param_40(n: any): any { return "a".concat(`${n}`, n, later()); }
function any_param_41(n: any): any { return String(n).concat(later()); }
function any_param_42(n: any): any { return "x".concat("a", n, later(), n, "b"); }
function any_param_43(n: any): any { return [n, later()].join("-"); }
function any_param_44(n: any): any { return [n].join("-") + later(); }
function any_param_45(n: any): any { return ["a", n].join(later()); }
function any_param_46(n: any): any { return [n, [n, later()]].join(); }
function any_param_47(n: any): any { return "a" + [n] + later() + "b"; }
function any_param_48(n: any): any { return `${[n, 1]}${later()}`; }
function any_param_49(n: any): any { return parseInt(n) + later(); }
function any_param_50(n: any): any { return parseFloat(n) + later(); }
function any_param_51(n: any): any { return isNaN(n) + later(); }
function any_param_52(n: any): any { return isFinite(n) + later(); }
function any_param_53(n: any): any { return Math.max(n, laterN()); }
function any_param_54(n: any): any { return Math.abs(n) + later(); }
function any_param_55(n: any): any { return Math.floor(n) + later(); }
function any_param_56(n: any): any { return Math.pow(n, laterN()) + later(); }
function any_param_57(n: any): any { return "abcdefghijkl".slice(n, laterN()); }
function any_param_58(n: any): any { return "abcdefghijkl".charAt(n) + later(); }
function any_param_59(n: any): any { return "abcdefghijkl".indexOf(n, laterN()); }
function any_param_60(n: any): any { return "abcdefghijkl".padEnd(n, later()); }
function any_param_61(n: any): any { return "ab".repeat(n) + later(); }
function any_param_62(n: any): any { return "a7b".replace("7", n) + later(); }
function any_param_63(n: any): any { return "a7b".split(n) + later(); }
function any_param_64(n: any): any { return "a7b".includes(n) + later(); }
function any_param_65(n: any): any { return encodeURIComponent(n) + later(); }
function any_param_66(n: any): any { return new String(n) + later(); }
function any_param_67(n: any): any { return new Number(n) + later(); }
function any_param_68(n: any): any { return String.raw`${n}${later()}`; }
function any_param_69(n: any): any { return String.raw({ raw: ["a", "b", "c"] }, n, later()); }
function any_param_70(n: any): any { return table[n] + later(); }
function any_param_71(n: any): any { return (table[n] = later()); }
function any_param_72(n: any): any { return (n in table) + later(); }
function any_param_73(n: any): any { return (n as any).length + later(); }
function any_param_74(n: any): any { return String(n).length + later(); }
function any_param_75(n: any): any { return `${n}`.length + later(); }
function any_param_76(n: any): any { return String(n).slice(0, laterN()); }
function any_param_77(n: any): any { return String(n) === later(); }
function any_param_78(n: any): any { return String(n) < later(); }
function any_param_79(n: any): any { return `${n}` === `${later()}`; }
function any_param_80(n: any): any { return Number(n) * laterN() + laterN(); }
function any_param_81(n: any): any { return Symbol(n).toString() + later(); }
function any_param_82(n: any): any { return RegExp(n).source + later(); }
function any_param_83(n: any): any { return Array(3).fill(0).join(n) + later(); }
function any_param_84(n: any): any { return loop(() => { s = s + n + later(); }); }
function any_param_85(n: any): any { return loop(() => { s = s + String(n) + later(); }); }
function any_param_86(n: any): any { return loop(() => { s = s + `${n}` + later(); }); }
function any_param_87(n: any): any { return loop(() => { s = s + "[" + n + "]" + later(); }); }
function any_param_88(n: any): any { return loop(() => { s += n + later(); }); }
function any_param_89(n: any): any { return loop(() => { s += String(n) + later(); }); }
function any_param_90(n: any): any { return loop(() => { s += `${n}${later()}`; }); }
function any_param_91(n: any): any { return loop(() => { s += n; s += later(); }); }
function any_param_92(n: any): any { return loop(() => { s = s + n; s = s + later(); }); }
function any_param_93(n: any): any { return loop(() => { s = "a" + n + later(); }); }
function any_param_94(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + n + later(); return t; }
function any_param_95(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(n) + later(); return t; }
function any_param_96(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${n}` + later(); return t; }
function any_param_97(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + n + "]" + later(); return t; }
function any_param_98(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += n + later(); return t; }
function any_param_99(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += String(n) + later(); return t; }
function any_param_100(n: any): any { let t = "x"; for (let i = 0; i < two; i++) { t += n; t += later(); } return t; }
function any_param_101(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + n + later(); return t; }
function any_module_0(n: any): any { return "a" + String(mod_any) + later() + "b"; }
function any_module_1(n: any): any { return "a" + String(mod_any) + later(); }
function any_module_2(n: any): any { return String(mod_any) + later(); }
function any_module_3(n: any): any { return String(mod_any) + later() + "b"; }
function any_module_4(n: any): any { return later() + String(mod_any) + later() + "b"; }
function any_module_5(n: any): any { return "a" + `${mod_any}` + later() + "b"; }
function any_module_6(n: any): any { return `a${mod_any}${later()}b`; }
function any_module_7(n: any): any { return `${mod_any}:${later()}`; }
function any_module_8(n: any): any { return `${mod_any}${later()}`; }
function any_module_9(n: any): any { return `${mod_any}${mod_any}${later()}`; }
function any_module_10(n: any): any { return `a${String(mod_any)}${later()}`; }
function any_module_11(n: any): any { return "a" + mod_any + later() + "b"; }
function any_module_12(n: any): any { return "a" + mod_any + later(); }
function any_module_13(n: any): any { return mod_any + "a" + later(); }
function any_module_14(n: any): any { return mod_any + "a" + later() + "b"; }
function any_module_15(n: any): any { return later() + mod_any + later(); }
function any_module_16(n: any): any { return mod_any + mod_any + later(); }
function any_module_17(n: any): any { return (mod_any as any).toString() + later(); }
function any_module_18(n: any): any { return "a" + (mod_any as any).toString() + later() + "b"; }
function any_module_19(n: any): any { return `${(mod_any as any).toString()}${later()}`; }
function any_module_20(n: any): any { return Number(mod_any) + later(); }
function any_module_21(n: any): any { return "a" + Number(mod_any) + later() + "b"; }
function any_module_22(n: any): any { return `${Number(mod_any)}${later()}`; }
function any_module_23(n: any): any { return "a" + (+mod_any) + later() + "b"; }
function any_module_24(n: any): any { return "a" + (-mod_any) + later(); }
function any_module_25(n: any): any { return (mod_any * 2) + later(); }
function any_module_26(n: any): any { return "a" + mod_any * 2 + later() + "b"; }
function any_module_27(n: any): any { return "a" + (mod_any - 1) + later() + "b"; }
function any_module_28(n: any): any { return "a" + (mod_any | 0) + later() + "b"; }
function any_module_29(n: any): any { return "a" + mod_any ** 2 + later() + "b"; }
function any_module_30(n: any): any { return mod_any * laterN() - laterN(); }
function any_module_31(n: any): any { return mod_any - 1 - laterN(); }
function any_module_32(n: any): any { return mod_any * 2 + mod_any * laterN(); }
function any_module_33(n: any): any { return mod_any < laterN(); }
function any_module_34(n: any): any { return mod_any * 2 < laterN(); }
function any_module_35(n: any): any { return mod_any + laterN(); }
function any_module_36(n: any): any { return mod_any == later(); }
function any_module_37(n: any): any { return "a".concat(mod_any, later()); }
function any_module_38(n: any): any { return "a".concat(mod_any) + later(); }
function any_module_39(n: any): any { return "a".concat(String(mod_any), later()); }
function any_module_40(n: any): any { return "a".concat(`${mod_any}`, mod_any, later()); }
function any_module_41(n: any): any { return String(mod_any).concat(later()); }
function any_module_42(n: any): any { return "x".concat("a", mod_any, later(), mod_any, "b"); }
function any_module_43(n: any): any { return [mod_any, later()].join("-"); }
function any_module_44(n: any): any { return [mod_any].join("-") + later(); }
function any_module_45(n: any): any { return ["a", mod_any].join(later()); }
function any_module_46(n: any): any { return [mod_any, [mod_any, later()]].join(); }
function any_module_47(n: any): any { return "a" + [mod_any] + later() + "b"; }
function any_module_48(n: any): any { return `${[mod_any, 1]}${later()}`; }
function any_module_49(n: any): any { return parseInt(mod_any) + later(); }
function any_module_50(n: any): any { return parseFloat(mod_any) + later(); }
function any_module_51(n: any): any { return isNaN(mod_any) + later(); }
function any_module_52(n: any): any { return isFinite(mod_any) + later(); }
function any_module_53(n: any): any { return Math.max(mod_any, laterN()); }
function any_module_54(n: any): any { return Math.abs(mod_any) + later(); }
function any_module_55(n: any): any { return Math.floor(mod_any) + later(); }
function any_module_56(n: any): any { return Math.pow(mod_any, laterN()) + later(); }
function any_module_57(n: any): any { return "abcdefghijkl".slice(mod_any, laterN()); }
function any_module_58(n: any): any { return "abcdefghijkl".charAt(mod_any) + later(); }
function any_module_59(n: any): any { return "abcdefghijkl".indexOf(mod_any, laterN()); }
function any_module_60(n: any): any { return "abcdefghijkl".padEnd(mod_any, later()); }
function any_module_61(n: any): any { return "ab".repeat(mod_any) + later(); }
function any_module_62(n: any): any { return "a7b".replace("7", mod_any) + later(); }
function any_module_63(n: any): any { return "a7b".split(mod_any) + later(); }
function any_module_64(n: any): any { return "a7b".includes(mod_any) + later(); }
function any_module_65(n: any): any { return encodeURIComponent(mod_any) + later(); }
function any_module_66(n: any): any { return new String(mod_any) + later(); }
function any_module_67(n: any): any { return new Number(mod_any) + later(); }
function any_module_68(n: any): any { return String.raw`${mod_any}${later()}`; }
function any_module_69(n: any): any { return String.raw({ raw: ["a", "b", "c"] }, mod_any, later()); }
function any_module_70(n: any): any { return table[mod_any] + later(); }
function any_module_71(n: any): any { return (table[mod_any] = later()); }
function any_module_72(n: any): any { return (mod_any in table) + later(); }
function any_module_73(n: any): any { return (mod_any as any).length + later(); }
function any_module_74(n: any): any { return String(mod_any).length + later(); }
function any_module_75(n: any): any { return `${mod_any}`.length + later(); }
function any_module_76(n: any): any { return String(mod_any).slice(0, laterN()); }
function any_module_77(n: any): any { return String(mod_any) === later(); }
function any_module_78(n: any): any { return String(mod_any) < later(); }
function any_module_79(n: any): any { return `${mod_any}` === `${later()}`; }
function any_module_80(n: any): any { return Number(mod_any) * laterN() + laterN(); }
function any_module_81(n: any): any { return Symbol(mod_any).toString() + later(); }
function any_module_82(n: any): any { return RegExp(mod_any).source + later(); }
function any_module_83(n: any): any { return Array(3).fill(0).join(mod_any) + later(); }
function any_module_84(n: any): any { return loop(() => { s = s + mod_any + later(); }); }
function any_module_85(n: any): any { return loop(() => { s = s + String(mod_any) + later(); }); }
function any_module_86(n: any): any { return loop(() => { s = s + `${mod_any}` + later(); }); }
function any_module_87(n: any): any { return loop(() => { s = s + "[" + mod_any + "]" + later(); }); }
function any_module_88(n: any): any { return loop(() => { s += mod_any + later(); }); }
function any_module_89(n: any): any { return loop(() => { s += String(mod_any) + later(); }); }
function any_module_90(n: any): any { return loop(() => { s += `${mod_any}${later()}`; }); }
function any_module_91(n: any): any { return loop(() => { s += mod_any; s += later(); }); }
function any_module_92(n: any): any { return loop(() => { s = s + mod_any; s = s + later(); }); }
function any_module_93(n: any): any { return loop(() => { s = "a" + mod_any + later(); }); }
function any_module_94(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + mod_any + later(); return t; }
function any_module_95(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(mod_any) + later(); return t; }
function any_module_96(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${mod_any}` + later(); return t; }
function any_module_97(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + mod_any + "]" + later(); return t; }
function any_module_98(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += mod_any + later(); return t; }
function any_module_99(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += String(mod_any) + later(); return t; }
function any_module_100(n: any): any { let t = "x"; for (let i = 0; i < two; i++) { t += mod_any; t += later(); } return t; }
function any_module_101(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + mod_any + later(); return t; }
function any_element_0(n: any): any { return "a" + String(list_any[0]) + later() + "b"; }
function any_element_1(n: any): any { return "a" + String(list_any[0]) + later(); }
function any_element_2(n: any): any { return String(list_any[0]) + later(); }
function any_element_3(n: any): any { return String(list_any[0]) + later() + "b"; }
function any_element_4(n: any): any { return later() + String(list_any[0]) + later() + "b"; }
function any_element_5(n: any): any { return "a" + `${list_any[0]}` + later() + "b"; }
function any_element_6(n: any): any { return `a${list_any[0]}${later()}b`; }
function any_element_7(n: any): any { return `${list_any[0]}:${later()}`; }
function any_element_8(n: any): any { return `${list_any[0]}${later()}`; }
function any_element_9(n: any): any { return `${list_any[0]}${list_any[0]}${later()}`; }
function any_element_10(n: any): any { return `a${String(list_any[0])}${later()}`; }
function any_element_11(n: any): any { return "a" + list_any[0] + later() + "b"; }
function any_element_12(n: any): any { return "a" + list_any[0] + later(); }
function any_element_13(n: any): any { return list_any[0] + "a" + later(); }
function any_element_14(n: any): any { return list_any[0] + "a" + later() + "b"; }
function any_element_15(n: any): any { return later() + list_any[0] + later(); }
function any_element_16(n: any): any { return list_any[0] + list_any[0] + later(); }
function any_element_17(n: any): any { return (list_any[0] as any).toString() + later(); }
function any_element_18(n: any): any { return "a" + (list_any[0] as any).toString() + later() + "b"; }
function any_element_19(n: any): any { return `${(list_any[0] as any).toString()}${later()}`; }
function any_element_20(n: any): any { return Number(list_any[0]) + later(); }
function any_element_21(n: any): any { return "a" + Number(list_any[0]) + later() + "b"; }
function any_element_22(n: any): any { return `${Number(list_any[0])}${later()}`; }
function any_element_23(n: any): any { return "a" + (+list_any[0]) + later() + "b"; }
function any_element_24(n: any): any { return "a" + (-list_any[0]) + later(); }
function any_element_25(n: any): any { return (list_any[0] * 2) + later(); }
function any_element_26(n: any): any { return "a" + list_any[0] * 2 + later() + "b"; }
function any_element_27(n: any): any { return "a" + (list_any[0] - 1) + later() + "b"; }
function any_element_28(n: any): any { return "a" + (list_any[0] | 0) + later() + "b"; }
function any_element_29(n: any): any { return "a" + list_any[0] ** 2 + later() + "b"; }
function any_element_30(n: any): any { return list_any[0] * laterN() - laterN(); }
function any_element_31(n: any): any { return list_any[0] - 1 - laterN(); }
function any_element_32(n: any): any { return list_any[0] * 2 + list_any[0] * laterN(); }
function any_element_33(n: any): any { return list_any[0] < laterN(); }
function any_element_34(n: any): any { return list_any[0] * 2 < laterN(); }
function any_element_35(n: any): any { return list_any[0] + laterN(); }
function any_element_36(n: any): any { return list_any[0] == later(); }
function any_element_37(n: any): any { return "a".concat(list_any[0], later()); }
function any_element_38(n: any): any { return "a".concat(list_any[0]) + later(); }
function any_element_39(n: any): any { return "a".concat(String(list_any[0]), later()); }
function any_element_40(n: any): any { return "a".concat(`${list_any[0]}`, list_any[0], later()); }
function any_element_41(n: any): any { return String(list_any[0]).concat(later()); }
function any_element_42(n: any): any { return "x".concat("a", list_any[0], later(), list_any[0], "b"); }
function any_element_43(n: any): any { return [list_any[0], later()].join("-"); }
function any_element_44(n: any): any { return [list_any[0]].join("-") + later(); }
function any_element_45(n: any): any { return ["a", list_any[0]].join(later()); }
function any_element_46(n: any): any { return [list_any[0], [list_any[0], later()]].join(); }
function any_element_47(n: any): any { return "a" + [list_any[0]] + later() + "b"; }
function any_element_48(n: any): any { return `${[list_any[0], 1]}${later()}`; }
function any_element_49(n: any): any { return parseInt(list_any[0]) + later(); }
function any_element_50(n: any): any { return parseFloat(list_any[0]) + later(); }
function any_element_51(n: any): any { return isNaN(list_any[0]) + later(); }
function any_element_52(n: any): any { return isFinite(list_any[0]) + later(); }
function any_element_53(n: any): any { return Math.max(list_any[0], laterN()); }
function any_element_54(n: any): any { return Math.abs(list_any[0]) + later(); }
function any_element_55(n: any): any { return Math.floor(list_any[0]) + later(); }
function any_element_56(n: any): any { return Math.pow(list_any[0], laterN()) + later(); }
function any_element_57(n: any): any { return "abcdefghijkl".slice(list_any[0], laterN()); }
function any_element_58(n: any): any { return "abcdefghijkl".charAt(list_any[0]) + later(); }
function any_element_59(n: any): any { return "abcdefghijkl".indexOf(list_any[0], laterN()); }
function any_element_60(n: any): any { return "abcdefghijkl".padEnd(list_any[0], later()); }
function any_element_61(n: any): any { return "ab".repeat(list_any[0]) + later(); }
function any_element_62(n: any): any { return "a7b".replace("7", list_any[0]) + later(); }
function any_element_63(n: any): any { return "a7b".split(list_any[0]) + later(); }
function any_element_64(n: any): any { return "a7b".includes(list_any[0]) + later(); }
function any_element_65(n: any): any { return encodeURIComponent(list_any[0]) + later(); }
function any_element_66(n: any): any { return new String(list_any[0]) + later(); }
function any_element_67(n: any): any { return new Number(list_any[0]) + later(); }
function any_element_68(n: any): any { return String.raw`${list_any[0]}${later()}`; }
function any_element_69(n: any): any { return String.raw({ raw: ["a", "b", "c"] }, list_any[0], later()); }
function any_element_70(n: any): any { return table[list_any[0]] + later(); }
function any_element_71(n: any): any { return (table[list_any[0]] = later()); }
function any_element_72(n: any): any { return (list_any[0] in table) + later(); }
function any_element_73(n: any): any { return (list_any[0] as any).length + later(); }
function any_element_74(n: any): any { return String(list_any[0]).length + later(); }
function any_element_75(n: any): any { return `${list_any[0]}`.length + later(); }
function any_element_76(n: any): any { return String(list_any[0]).slice(0, laterN()); }
function any_element_77(n: any): any { return String(list_any[0]) === later(); }
function any_element_78(n: any): any { return String(list_any[0]) < later(); }
function any_element_79(n: any): any { return `${list_any[0]}` === `${later()}`; }
function any_element_80(n: any): any { return Number(list_any[0]) * laterN() + laterN(); }
function any_element_81(n: any): any { return Symbol(list_any[0]).toString() + later(); }
function any_element_82(n: any): any { return RegExp(list_any[0]).source + later(); }
function any_element_83(n: any): any { return Array(3).fill(0).join(list_any[0]) + later(); }
function any_element_84(n: any): any { return loop(() => { s = s + list_any[0] + later(); }); }
function any_element_85(n: any): any { return loop(() => { s = s + String(list_any[0]) + later(); }); }
function any_element_86(n: any): any { return loop(() => { s = s + `${list_any[0]}` + later(); }); }
function any_element_87(n: any): any { return loop(() => { s = s + "[" + list_any[0] + "]" + later(); }); }
function any_element_88(n: any): any { return loop(() => { s += list_any[0] + later(); }); }
function any_element_89(n: any): any { return loop(() => { s += String(list_any[0]) + later(); }); }
function any_element_90(n: any): any { return loop(() => { s += `${list_any[0]}${later()}`; }); }
function any_element_91(n: any): any { return loop(() => { s += list_any[0]; s += later(); }); }
function any_element_92(n: any): any { return loop(() => { s = s + list_any[0]; s = s + later(); }); }
function any_element_93(n: any): any { return loop(() => { s = "a" + list_any[0] + later(); }); }
function any_element_94(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + list_any[0] + later(); return t; }
function any_element_95(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(list_any[0]) + later(); return t; }
function any_element_96(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${list_any[0]}` + later(); return t; }
function any_element_97(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + list_any[0] + "]" + later(); return t; }
function any_element_98(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += list_any[0] + later(); return t; }
function any_element_99(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += String(list_any[0]) + later(); return t; }
function any_element_100(n: any): any { let t = "x"; for (let i = 0; i < two; i++) { t += list_any[0]; t += later(); } return t; }
function any_element_101(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + list_any[0] + later(); return t; }
function any_field_0(n: any): any { return "a" + String(rec_any.f) + later() + "b"; }
function any_field_1(n: any): any { return "a" + String(rec_any.f) + later(); }
function any_field_2(n: any): any { return String(rec_any.f) + later(); }
function any_field_3(n: any): any { return String(rec_any.f) + later() + "b"; }
function any_field_4(n: any): any { return later() + String(rec_any.f) + later() + "b"; }
function any_field_5(n: any): any { return "a" + `${rec_any.f}` + later() + "b"; }
function any_field_6(n: any): any { return `a${rec_any.f}${later()}b`; }
function any_field_7(n: any): any { return `${rec_any.f}:${later()}`; }
function any_field_8(n: any): any { return `${rec_any.f}${later()}`; }
function any_field_9(n: any): any { return `${rec_any.f}${rec_any.f}${later()}`; }
function any_field_10(n: any): any { return `a${String(rec_any.f)}${later()}`; }
function any_field_11(n: any): any { return "a" + rec_any.f + later() + "b"; }
function any_field_12(n: any): any { return "a" + rec_any.f + later(); }
function any_field_13(n: any): any { return rec_any.f + "a" + later(); }
function any_field_14(n: any): any { return rec_any.f + "a" + later() + "b"; }
function any_field_15(n: any): any { return later() + rec_any.f + later(); }
function any_field_16(n: any): any { return rec_any.f + rec_any.f + later(); }
function any_field_17(n: any): any { return (rec_any.f as any).toString() + later(); }
function any_field_18(n: any): any { return "a" + (rec_any.f as any).toString() + later() + "b"; }
function any_field_19(n: any): any { return `${(rec_any.f as any).toString()}${later()}`; }
function any_field_20(n: any): any { return Number(rec_any.f) + later(); }
function any_field_21(n: any): any { return "a" + Number(rec_any.f) + later() + "b"; }
function any_field_22(n: any): any { return `${Number(rec_any.f)}${later()}`; }
function any_field_23(n: any): any { return "a" + (+rec_any.f) + later() + "b"; }
function any_field_24(n: any): any { return "a" + (-rec_any.f) + later(); }
function any_field_25(n: any): any { return (rec_any.f * 2) + later(); }
function any_field_26(n: any): any { return "a" + rec_any.f * 2 + later() + "b"; }
function any_field_27(n: any): any { return "a" + (rec_any.f - 1) + later() + "b"; }
function any_field_28(n: any): any { return "a" + (rec_any.f | 0) + later() + "b"; }
function any_field_29(n: any): any { return "a" + rec_any.f ** 2 + later() + "b"; }
function any_field_30(n: any): any { return rec_any.f * laterN() - laterN(); }
function any_field_31(n: any): any { return rec_any.f - 1 - laterN(); }
function any_field_32(n: any): any { return rec_any.f * 2 + rec_any.f * laterN(); }
function any_field_33(n: any): any { return rec_any.f < laterN(); }
function any_field_34(n: any): any { return rec_any.f * 2 < laterN(); }
function any_field_35(n: any): any { return rec_any.f + laterN(); }
function any_field_36(n: any): any { return rec_any.f == later(); }
function any_field_37(n: any): any { return "a".concat(rec_any.f, later()); }
function any_field_38(n: any): any { return "a".concat(rec_any.f) + later(); }
function any_field_39(n: any): any { return "a".concat(String(rec_any.f), later()); }
function any_field_40(n: any): any { return "a".concat(`${rec_any.f}`, rec_any.f, later()); }
function any_field_41(n: any): any { return String(rec_any.f).concat(later()); }
function any_field_42(n: any): any { return "x".concat("a", rec_any.f, later(), rec_any.f, "b"); }
function any_field_43(n: any): any { return [rec_any.f, later()].join("-"); }
function any_field_44(n: any): any { return [rec_any.f].join("-") + later(); }
function any_field_45(n: any): any { return ["a", rec_any.f].join(later()); }
function any_field_46(n: any): any { return [rec_any.f, [rec_any.f, later()]].join(); }
function any_field_47(n: any): any { return "a" + [rec_any.f] + later() + "b"; }
function any_field_48(n: any): any { return `${[rec_any.f, 1]}${later()}`; }
function any_field_49(n: any): any { return parseInt(rec_any.f) + later(); }
function any_field_50(n: any): any { return parseFloat(rec_any.f) + later(); }
function any_field_51(n: any): any { return isNaN(rec_any.f) + later(); }
function any_field_52(n: any): any { return isFinite(rec_any.f) + later(); }
function any_field_53(n: any): any { return Math.max(rec_any.f, laterN()); }
function any_field_54(n: any): any { return Math.abs(rec_any.f) + later(); }
function any_field_55(n: any): any { return Math.floor(rec_any.f) + later(); }
function any_field_56(n: any): any { return Math.pow(rec_any.f, laterN()) + later(); }
function any_field_57(n: any): any { return "abcdefghijkl".slice(rec_any.f, laterN()); }
function any_field_58(n: any): any { return "abcdefghijkl".charAt(rec_any.f) + later(); }
function any_field_59(n: any): any { return "abcdefghijkl".indexOf(rec_any.f, laterN()); }
function any_field_60(n: any): any { return "abcdefghijkl".padEnd(rec_any.f, later()); }
function any_field_61(n: any): any { return "ab".repeat(rec_any.f) + later(); }
function any_field_62(n: any): any { return "a7b".replace("7", rec_any.f) + later(); }
function any_field_63(n: any): any { return "a7b".split(rec_any.f) + later(); }
function any_field_64(n: any): any { return "a7b".includes(rec_any.f) + later(); }
function any_field_65(n: any): any { return encodeURIComponent(rec_any.f) + later(); }
function any_field_66(n: any): any { return new String(rec_any.f) + later(); }
function any_field_67(n: any): any { return new Number(rec_any.f) + later(); }
function any_field_68(n: any): any { return String.raw`${rec_any.f}${later()}`; }
function any_field_69(n: any): any { return String.raw({ raw: ["a", "b", "c"] }, rec_any.f, later()); }
function any_field_70(n: any): any { return table[rec_any.f] + later(); }
function any_field_71(n: any): any { return (table[rec_any.f] = later()); }
function any_field_72(n: any): any { return (rec_any.f in table) + later(); }
function any_field_73(n: any): any { return (rec_any.f as any).length + later(); }
function any_field_74(n: any): any { return String(rec_any.f).length + later(); }
function any_field_75(n: any): any { return `${rec_any.f}`.length + later(); }
function any_field_76(n: any): any { return String(rec_any.f).slice(0, laterN()); }
function any_field_77(n: any): any { return String(rec_any.f) === later(); }
function any_field_78(n: any): any { return String(rec_any.f) < later(); }
function any_field_79(n: any): any { return `${rec_any.f}` === `${later()}`; }
function any_field_80(n: any): any { return Number(rec_any.f) * laterN() + laterN(); }
function any_field_81(n: any): any { return Symbol(rec_any.f).toString() + later(); }
function any_field_82(n: any): any { return RegExp(rec_any.f).source + later(); }
function any_field_83(n: any): any { return Array(3).fill(0).join(rec_any.f) + later(); }
function any_field_84(n: any): any { return loop(() => { s = s + rec_any.f + later(); }); }
function any_field_85(n: any): any { return loop(() => { s = s + String(rec_any.f) + later(); }); }
function any_field_86(n: any): any { return loop(() => { s = s + `${rec_any.f}` + later(); }); }
function any_field_87(n: any): any { return loop(() => { s = s + "[" + rec_any.f + "]" + later(); }); }
function any_field_88(n: any): any { return loop(() => { s += rec_any.f + later(); }); }
function any_field_89(n: any): any { return loop(() => { s += String(rec_any.f) + later(); }); }
function any_field_90(n: any): any { return loop(() => { s += `${rec_any.f}${later()}`; }); }
function any_field_91(n: any): any { return loop(() => { s += rec_any.f; s += later(); }); }
function any_field_92(n: any): any { return loop(() => { s = s + rec_any.f; s = s + later(); }); }
function any_field_93(n: any): any { return loop(() => { s = "a" + rec_any.f + later(); }); }
function any_field_94(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + rec_any.f + later(); return t; }
function any_field_95(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + String(rec_any.f) + later(); return t; }
function any_field_96(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + `${rec_any.f}` + later(); return t; }
function any_field_97(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + rec_any.f + "]" + later(); return t; }
function any_field_98(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += rec_any.f + later(); return t; }
function any_field_99(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += String(rec_any.f) + later(); return t; }
function any_field_100(n: any): any { let t = "x"; for (let i = 0; i < two; i++) { t += rec_any.f; t += later(); } return t; }
function any_field_101(n: any): any { let t = "x"; for (let i = 0; i < two; i++) t += "a" + rec_any.f + later(); return t; }
function any_local_0(n: any): any { const m: any = n; return "a" + String(m) + later() + "b"; }
function any_local_1(n: any): any { const m: any = n; return "a" + String(m) + later(); }
function any_local_2(n: any): any { const m: any = n; return String(m) + later(); }
function any_local_3(n: any): any { const m: any = n; return String(m) + later() + "b"; }
function any_local_4(n: any): any { const m: any = n; return later() + String(m) + later() + "b"; }
function any_local_5(n: any): any { const m: any = n; return "a" + `${m}` + later() + "b"; }
function any_local_6(n: any): any { const m: any = n; return `a${m}${later()}b`; }
function any_local_7(n: any): any { const m: any = n; return `${m}:${later()}`; }
function any_local_8(n: any): any { const m: any = n; return `${m}${later()}`; }
function any_local_9(n: any): any { const m: any = n; return `${m}${m}${later()}`; }
function any_local_10(n: any): any { const m: any = n; return `a${String(m)}${later()}`; }
function any_local_11(n: any): any { const m: any = n; return "a" + m + later() + "b"; }
function any_local_12(n: any): any { const m: any = n; return "a" + m + later(); }
function any_local_13(n: any): any { const m: any = n; return m + "a" + later(); }
function any_local_14(n: any): any { const m: any = n; return m + "a" + later() + "b"; }
function any_local_15(n: any): any { const m: any = n; return later() + m + later(); }
function any_local_16(n: any): any { const m: any = n; return m + m + later(); }
function any_local_17(n: any): any { const m: any = n; return (m as any).toString() + later(); }
function any_local_18(n: any): any { const m: any = n; return "a" + (m as any).toString() + later() + "b"; }
function any_local_19(n: any): any { const m: any = n; return `${(m as any).toString()}${later()}`; }
function any_local_20(n: any): any { const m: any = n; return Number(m) + later(); }
function any_local_21(n: any): any { const m: any = n; return "a" + Number(m) + later() + "b"; }
function any_local_22(n: any): any { const m: any = n; return `${Number(m)}${later()}`; }
function any_local_23(n: any): any { const m: any = n; return "a" + (+m) + later() + "b"; }
function any_local_24(n: any): any { const m: any = n; return "a" + (-m) + later(); }
function any_local_25(n: any): any { const m: any = n; return (m * 2) + later(); }
function any_local_26(n: any): any { const m: any = n; return "a" + m * 2 + later() + "b"; }
function any_local_27(n: any): any { const m: any = n; return "a" + (m - 1) + later() + "b"; }
function any_local_28(n: any): any { const m: any = n; return "a" + (m | 0) + later() + "b"; }
function any_local_29(n: any): any { const m: any = n; return "a" + m ** 2 + later() + "b"; }
function any_local_30(n: any): any { const m: any = n; return m * laterN() - laterN(); }
function any_local_31(n: any): any { const m: any = n; return m - 1 - laterN(); }
function any_local_32(n: any): any { const m: any = n; return m * 2 + m * laterN(); }
function any_local_33(n: any): any { const m: any = n; return m < laterN(); }
function any_local_34(n: any): any { const m: any = n; return m * 2 < laterN(); }
function any_local_35(n: any): any { const m: any = n; return m + laterN(); }
function any_local_36(n: any): any { const m: any = n; return m == later(); }
function any_local_37(n: any): any { const m: any = n; return "a".concat(m, later()); }
function any_local_38(n: any): any { const m: any = n; return "a".concat(m) + later(); }
function any_local_39(n: any): any { const m: any = n; return "a".concat(String(m), later()); }
function any_local_40(n: any): any { const m: any = n; return "a".concat(`${m}`, m, later()); }
function any_local_41(n: any): any { const m: any = n; return String(m).concat(later()); }
function any_local_42(n: any): any { const m: any = n; return "x".concat("a", m, later(), m, "b"); }
function any_local_43(n: any): any { const m: any = n; return [m, later()].join("-"); }
function any_local_44(n: any): any { const m: any = n; return [m].join("-") + later(); }
function any_local_45(n: any): any { const m: any = n; return ["a", m].join(later()); }
function any_local_46(n: any): any { const m: any = n; return [m, [m, later()]].join(); }
function any_local_47(n: any): any { const m: any = n; return "a" + [m] + later() + "b"; }
function any_local_48(n: any): any { const m: any = n; return `${[m, 1]}${later()}`; }
function any_local_49(n: any): any { const m: any = n; return parseInt(m) + later(); }
function any_local_50(n: any): any { const m: any = n; return parseFloat(m) + later(); }
function any_local_51(n: any): any { const m: any = n; return isNaN(m) + later(); }
function any_local_52(n: any): any { const m: any = n; return isFinite(m) + later(); }
function any_local_53(n: any): any { const m: any = n; return Math.max(m, laterN()); }
function any_local_54(n: any): any { const m: any = n; return Math.abs(m) + later(); }
function any_local_55(n: any): any { const m: any = n; return Math.floor(m) + later(); }
function any_local_56(n: any): any { const m: any = n; return Math.pow(m, laterN()) + later(); }
function any_local_57(n: any): any { const m: any = n; return "abcdefghijkl".slice(m, laterN()); }
function any_local_58(n: any): any { const m: any = n; return "abcdefghijkl".charAt(m) + later(); }
function any_local_59(n: any): any { const m: any = n; return "abcdefghijkl".indexOf(m, laterN()); }
function any_local_60(n: any): any { const m: any = n; return "abcdefghijkl".padEnd(m, later()); }
function any_local_61(n: any): any { const m: any = n; return "ab".repeat(m) + later(); }
function any_local_62(n: any): any { const m: any = n; return "a7b".replace("7", m) + later(); }
function any_local_63(n: any): any { const m: any = n; return "a7b".split(m) + later(); }
function any_local_64(n: any): any { const m: any = n; return "a7b".includes(m) + later(); }
function any_local_65(n: any): any { const m: any = n; return encodeURIComponent(m) + later(); }
function any_local_66(n: any): any { const m: any = n; return new String(m) + later(); }
function any_local_67(n: any): any { const m: any = n; return new Number(m) + later(); }
function any_local_68(n: any): any { const m: any = n; return String.raw`${m}${later()}`; }
function any_local_69(n: any): any { const m: any = n; return String.raw({ raw: ["a", "b", "c"] }, m, later()); }
function any_local_70(n: any): any { const m: any = n; return table[m] + later(); }
function any_local_71(n: any): any { const m: any = n; return (table[m] = later()); }
function any_local_72(n: any): any { const m: any = n; return (m in table) + later(); }
function any_local_73(n: any): any { const m: any = n; return (m as any).length + later(); }
function any_local_74(n: any): any { const m: any = n; return String(m).length + later(); }
function any_local_75(n: any): any { const m: any = n; return `${m}`.length + later(); }
function any_local_76(n: any): any { const m: any = n; return String(m).slice(0, laterN()); }
function any_local_77(n: any): any { const m: any = n; return String(m) === later(); }
function any_local_78(n: any): any { const m: any = n; return String(m) < later(); }
function any_local_79(n: any): any { const m: any = n; return `${m}` === `${later()}`; }
function any_local_80(n: any): any { const m: any = n; return Number(m) * laterN() + laterN(); }
function any_local_81(n: any): any { const m: any = n; return Symbol(m).toString() + later(); }
function any_local_82(n: any): any { const m: any = n; return RegExp(m).source + later(); }
function any_local_83(n: any): any { const m: any = n; return Array(3).fill(0).join(m) + later(); }
function any_local_84(n: any): any { const m: any = n; return loop(() => { s = s + m + later(); }); }
function any_local_85(n: any): any { const m: any = n; return loop(() => { s = s + String(m) + later(); }); }
function any_local_86(n: any): any { const m: any = n; return loop(() => { s = s + `${m}` + later(); }); }
function any_local_87(n: any): any { const m: any = n; return loop(() => { s = s + "[" + m + "]" + later(); }); }
function any_local_88(n: any): any { const m: any = n; return loop(() => { s += m + later(); }); }
function any_local_89(n: any): any { const m: any = n; return loop(() => { s += String(m) + later(); }); }
function any_local_90(n: any): any { const m: any = n; return loop(() => { s += `${m}${later()}`; }); }
function any_local_91(n: any): any { const m: any = n; return loop(() => { s += m; s += later(); }); }
function any_local_92(n: any): any { const m: any = n; return loop(() => { s = s + m; s = s + later(); }); }
function any_local_93(n: any): any { const m: any = n; return loop(() => { s = "a" + m + later(); }); }
function any_local_94(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t = t + m + later(); return t; }
function any_local_95(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t = t + String(m) + later(); return t; }
function any_local_96(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t = t + `${m}` + later(); return t; }
function any_local_97(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t = t + "[" + m + "]" + later(); return t; }
function any_local_98(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t += m + later(); return t; }
function any_local_99(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t += String(m) + later(); return t; }
function any_local_100(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) { t += m; t += later(); } return t; }
function any_local_101(n: any): any { const m: any = n; let t = "x"; for (let i = 0; i < two; i++) t += "a" + m + later(); return t; }
const forms: string[] = [
  "\"a\" + String(N) + later() + \"b\"",
  "\"a\" + String(N) + later()",
  "String(N) + later()",
  "String(N) + later() + \"b\"",
  "later() + String(N) + later() + \"b\"",
  "\"a\" + `${N}` + later() + \"b\"",
  "`a${N}${later()}b`",
  "`${N}:${later()}`",
  "`${N}${later()}`",
  "`${N}${N}${later()}`",
  "`a${String(N)}${later()}`",
  "\"a\" + N + later() + \"b\"",
  "\"a\" + N + later()",
  "N + \"a\" + later()",
  "N + \"a\" + later() + \"b\"",
  "later() + N + later()",
  "N + N + later()",
  "N.toString() + later()",
  "\"a\" + N.toString() + later() + \"b\"",
  "`${N.toString()}${later()}`",
  "Number(N) + later()",
  "\"a\" + Number(N) + later() + \"b\"",
  "`${Number(N)}${later()}`",
  "\"a\" + (+N) + later() + \"b\"",
  "\"a\" + (-N) + later()",
  "(N * 2) + later()",
  "\"a\" + N * 2 + later() + \"b\"",
  "\"a\" + (N - 1) + later() + \"b\"",
  "\"a\" + (N | 0) + later() + \"b\"",
  "\"a\" + N ** 2 + later() + \"b\"",
  "N * laterN() - laterN()",
  "N - 1 - laterN()",
  "N * 2 + N * laterN()",
  "N < laterN()",
  "N * 2 < laterN()",
  "N + laterN()",
  "N == later()",
  "\"a\".concat(N, later())",
  "\"a\".concat(N) + later()",
  "\"a\".concat(String(N), later())",
  "\"a\".concat(`${N}`, N, later())",
  "String(N).concat(later())",
  "\"x\".concat(\"a\", N, later(), N, \"b\")",
  "[N, later()].join(\"-\")",
  "[N].join(\"-\") + later()",
  "[\"a\", N].join(later())",
  "[N, [N, later()]].join()",
  "\"a\" + [N] + later() + \"b\"",
  "`${[N, 1]}${later()}`",
  "parseInt(N) + later()",
  "parseFloat(N) + later()",
  "isNaN(N) + later()",
  "isFinite(N) + later()",
  "Math.max(N, laterN())",
  "Math.abs(N) + later()",
  "Math.floor(N) + later()",
  "Math.pow(N, laterN()) + later()",
  "\"abcdefghijkl\".slice(N, laterN())",
  "\"abcdefghijkl\".charAt(N) + later()",
  "\"abcdefghijkl\".indexOf(N, laterN())",
  "\"abcdefghijkl\".padEnd(N, later())",
  "\"ab\".repeat(N) + later()",
  "\"a7b\".replace(\"7\", N) + later()",
  "\"a7b\".split(N) + later()",
  "\"a7b\".includes(N) + later()",
  "encodeURIComponent(N) + later()",
  "new String(N) + later()",
  "new Number(N) + later()",
  "String.raw`${N}${later()}`",
  "String.raw({ raw: [\"a\", \"b\", \"c\"] }, N, later())",
  "table[N] + later()",
  "(table[N] = later())",
  "(N in table) + later()",
  "N.length + later()",
  "String(N).length + later()",
  "`${N}`.length + later()",
  "String(N).slice(0, laterN())",
  "String(N) === later()",
  "String(N) < later()",
  "`${N}` === `${later()}`",
  "Number(N) * laterN() + laterN()",
  "Symbol(N).toString() + later()",
  "RegExp(N).source + later()",
  "Array(3).fill(0).join(N) + later()",
  "loop(() => { s = s + N + later(); })",
  "loop(() => { s = s + String(N) + later(); })",
  "loop(() => { s = s + `${N}` + later(); })",
  "loop(() => { s = s + \"[\" + N + \"]\" + later(); })",
  "loop(() => { s += N + later(); })",
  "loop(() => { s += String(N) + later(); })",
  "loop(() => { s += `${N}${later()}`; })",
  "loop(() => { s += N; s += later(); })",
  "loop(() => { s = s + N; s = s + later(); })",
  "loop(() => { s = \"a\" + N + later(); })",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t = t + N + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t = t + String(N) + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t = t + `${N}` + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t = t + \"[\" + N + \"]\" + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t += N + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t += String(N) + later(); return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) { t += N; t += later(); } return t;",
  "LOCAL t = \"x\"; for (let i = 0; i < two; i++) t += \"a\" + N + later(); return t;",
];
const calls: [string, number, (n: any) => any][] = [
  ["number param", 0, number_param_0],
  ["number param", 1, number_param_1],
  ["number param", 2, number_param_2],
  ["number param", 3, number_param_3],
  ["number param", 4, number_param_4],
  ["number param", 5, number_param_5],
  ["number param", 6, number_param_6],
  ["number param", 7, number_param_7],
  ["number param", 8, number_param_8],
  ["number param", 9, number_param_9],
  ["number param", 10, number_param_10],
  ["number param", 11, number_param_11],
  ["number param", 12, number_param_12],
  ["number param", 13, number_param_13],
  ["number param", 14, number_param_14],
  ["number param", 15, number_param_15],
  ["number param", 16, number_param_16],
  ["number param", 17, number_param_17],
  ["number param", 18, number_param_18],
  ["number param", 19, number_param_19],
  ["number param", 20, number_param_20],
  ["number param", 21, number_param_21],
  ["number param", 22, number_param_22],
  ["number param", 23, number_param_23],
  ["number param", 24, number_param_24],
  ["number param", 25, number_param_25],
  ["number param", 26, number_param_26],
  ["number param", 27, number_param_27],
  ["number param", 28, number_param_28],
  ["number param", 29, number_param_29],
  ["number param", 30, number_param_30],
  ["number param", 31, number_param_31],
  ["number param", 32, number_param_32],
  ["number param", 33, number_param_33],
  ["number param", 34, number_param_34],
  ["number param", 35, number_param_35],
  ["number param", 36, number_param_36],
  ["number param", 37, number_param_37],
  ["number param", 38, number_param_38],
  ["number param", 39, number_param_39],
  ["number param", 40, number_param_40],
  ["number param", 41, number_param_41],
  ["number param", 42, number_param_42],
  ["number param", 43, number_param_43],
  ["number param", 44, number_param_44],
  ["number param", 45, number_param_45],
  ["number param", 46, number_param_46],
  ["number param", 47, number_param_47],
  ["number param", 48, number_param_48],
  ["number param", 49, number_param_49],
  ["number param", 50, number_param_50],
  ["number param", 51, number_param_51],
  ["number param", 52, number_param_52],
  ["number param", 53, number_param_53],
  ["number param", 54, number_param_54],
  ["number param", 55, number_param_55],
  ["number param", 56, number_param_56],
  ["number param", 57, number_param_57],
  ["number param", 58, number_param_58],
  ["number param", 59, number_param_59],
  ["number param", 60, number_param_60],
  ["number param", 61, number_param_61],
  ["number param", 62, number_param_62],
  ["number param", 63, number_param_63],
  ["number param", 64, number_param_64],
  ["number param", 65, number_param_65],
  ["number param", 66, number_param_66],
  ["number param", 67, number_param_67],
  ["number param", 68, number_param_68],
  ["number param", 69, number_param_69],
  ["number param", 70, number_param_70],
  ["number param", 71, number_param_71],
  ["number param", 72, number_param_72],
  ["number param", 73, number_param_73],
  ["number param", 74, number_param_74],
  ["number param", 75, number_param_75],
  ["number param", 76, number_param_76],
  ["number param", 77, number_param_77],
  ["number param", 78, number_param_78],
  ["number param", 79, number_param_79],
  ["number param", 80, number_param_80],
  ["number param", 81, number_param_81],
  ["number param", 82, number_param_82],
  ["number param", 83, number_param_83],
  ["number param", 84, number_param_84],
  ["number param", 85, number_param_85],
  ["number param", 86, number_param_86],
  ["number param", 87, number_param_87],
  ["number param", 88, number_param_88],
  ["number param", 89, number_param_89],
  ["number param", 90, number_param_90],
  ["number param", 91, number_param_91],
  ["number param", 92, number_param_92],
  ["number param", 93, number_param_93],
  ["number param", 94, number_param_94],
  ["number param", 95, number_param_95],
  ["number param", 96, number_param_96],
  ["number param", 97, number_param_97],
  ["number param", 98, number_param_98],
  ["number param", 99, number_param_99],
  ["number param", 100, number_param_100],
  ["number param", 101, number_param_101],
  ["number module", 0, number_module_0],
  ["number module", 1, number_module_1],
  ["number module", 2, number_module_2],
  ["number module", 3, number_module_3],
  ["number module", 4, number_module_4],
  ["number module", 5, number_module_5],
  ["number module", 6, number_module_6],
  ["number module", 7, number_module_7],
  ["number module", 8, number_module_8],
  ["number module", 9, number_module_9],
  ["number module", 10, number_module_10],
  ["number module", 11, number_module_11],
  ["number module", 12, number_module_12],
  ["number module", 13, number_module_13],
  ["number module", 14, number_module_14],
  ["number module", 15, number_module_15],
  ["number module", 16, number_module_16],
  ["number module", 17, number_module_17],
  ["number module", 18, number_module_18],
  ["number module", 19, number_module_19],
  ["number module", 20, number_module_20],
  ["number module", 21, number_module_21],
  ["number module", 22, number_module_22],
  ["number module", 23, number_module_23],
  ["number module", 24, number_module_24],
  ["number module", 25, number_module_25],
  ["number module", 26, number_module_26],
  ["number module", 27, number_module_27],
  ["number module", 28, number_module_28],
  ["number module", 29, number_module_29],
  ["number module", 30, number_module_30],
  ["number module", 31, number_module_31],
  ["number module", 32, number_module_32],
  ["number module", 33, number_module_33],
  ["number module", 34, number_module_34],
  ["number module", 35, number_module_35],
  ["number module", 36, number_module_36],
  ["number module", 37, number_module_37],
  ["number module", 38, number_module_38],
  ["number module", 39, number_module_39],
  ["number module", 40, number_module_40],
  ["number module", 41, number_module_41],
  ["number module", 42, number_module_42],
  ["number module", 43, number_module_43],
  ["number module", 44, number_module_44],
  ["number module", 45, number_module_45],
  ["number module", 46, number_module_46],
  ["number module", 47, number_module_47],
  ["number module", 48, number_module_48],
  ["number module", 49, number_module_49],
  ["number module", 50, number_module_50],
  ["number module", 51, number_module_51],
  ["number module", 52, number_module_52],
  ["number module", 53, number_module_53],
  ["number module", 54, number_module_54],
  ["number module", 55, number_module_55],
  ["number module", 56, number_module_56],
  ["number module", 57, number_module_57],
  ["number module", 58, number_module_58],
  ["number module", 59, number_module_59],
  ["number module", 60, number_module_60],
  ["number module", 61, number_module_61],
  ["number module", 62, number_module_62],
  ["number module", 63, number_module_63],
  ["number module", 64, number_module_64],
  ["number module", 65, number_module_65],
  ["number module", 66, number_module_66],
  ["number module", 67, number_module_67],
  ["number module", 68, number_module_68],
  ["number module", 69, number_module_69],
  ["number module", 70, number_module_70],
  ["number module", 71, number_module_71],
  ["number module", 72, number_module_72],
  ["number module", 73, number_module_73],
  ["number module", 74, number_module_74],
  ["number module", 75, number_module_75],
  ["number module", 76, number_module_76],
  ["number module", 77, number_module_77],
  ["number module", 78, number_module_78],
  ["number module", 79, number_module_79],
  ["number module", 80, number_module_80],
  ["number module", 81, number_module_81],
  ["number module", 82, number_module_82],
  ["number module", 83, number_module_83],
  ["number module", 84, number_module_84],
  ["number module", 85, number_module_85],
  ["number module", 86, number_module_86],
  ["number module", 87, number_module_87],
  ["number module", 88, number_module_88],
  ["number module", 89, number_module_89],
  ["number module", 90, number_module_90],
  ["number module", 91, number_module_91],
  ["number module", 92, number_module_92],
  ["number module", 93, number_module_93],
  ["number module", 94, number_module_94],
  ["number module", 95, number_module_95],
  ["number module", 96, number_module_96],
  ["number module", 97, number_module_97],
  ["number module", 98, number_module_98],
  ["number module", 99, number_module_99],
  ["number module", 100, number_module_100],
  ["number module", 101, number_module_101],
  ["number element", 0, number_element_0],
  ["number element", 1, number_element_1],
  ["number element", 2, number_element_2],
  ["number element", 3, number_element_3],
  ["number element", 4, number_element_4],
  ["number element", 5, number_element_5],
  ["number element", 6, number_element_6],
  ["number element", 7, number_element_7],
  ["number element", 8, number_element_8],
  ["number element", 9, number_element_9],
  ["number element", 10, number_element_10],
  ["number element", 11, number_element_11],
  ["number element", 12, number_element_12],
  ["number element", 13, number_element_13],
  ["number element", 14, number_element_14],
  ["number element", 15, number_element_15],
  ["number element", 16, number_element_16],
  ["number element", 17, number_element_17],
  ["number element", 18, number_element_18],
  ["number element", 19, number_element_19],
  ["number element", 20, number_element_20],
  ["number element", 21, number_element_21],
  ["number element", 22, number_element_22],
  ["number element", 23, number_element_23],
  ["number element", 24, number_element_24],
  ["number element", 25, number_element_25],
  ["number element", 26, number_element_26],
  ["number element", 27, number_element_27],
  ["number element", 28, number_element_28],
  ["number element", 29, number_element_29],
  ["number element", 30, number_element_30],
  ["number element", 31, number_element_31],
  ["number element", 32, number_element_32],
  ["number element", 33, number_element_33],
  ["number element", 34, number_element_34],
  ["number element", 35, number_element_35],
  ["number element", 36, number_element_36],
  ["number element", 37, number_element_37],
  ["number element", 38, number_element_38],
  ["number element", 39, number_element_39],
  ["number element", 40, number_element_40],
  ["number element", 41, number_element_41],
  ["number element", 42, number_element_42],
  ["number element", 43, number_element_43],
  ["number element", 44, number_element_44],
  ["number element", 45, number_element_45],
  ["number element", 46, number_element_46],
  ["number element", 47, number_element_47],
  ["number element", 48, number_element_48],
  ["number element", 49, number_element_49],
  ["number element", 50, number_element_50],
  ["number element", 51, number_element_51],
  ["number element", 52, number_element_52],
  ["number element", 53, number_element_53],
  ["number element", 54, number_element_54],
  ["number element", 55, number_element_55],
  ["number element", 56, number_element_56],
  ["number element", 57, number_element_57],
  ["number element", 58, number_element_58],
  ["number element", 59, number_element_59],
  ["number element", 60, number_element_60],
  ["number element", 61, number_element_61],
  ["number element", 62, number_element_62],
  ["number element", 63, number_element_63],
  ["number element", 64, number_element_64],
  ["number element", 65, number_element_65],
  ["number element", 66, number_element_66],
  ["number element", 67, number_element_67],
  ["number element", 68, number_element_68],
  ["number element", 69, number_element_69],
  ["number element", 70, number_element_70],
  ["number element", 71, number_element_71],
  ["number element", 72, number_element_72],
  ["number element", 73, number_element_73],
  ["number element", 74, number_element_74],
  ["number element", 75, number_element_75],
  ["number element", 76, number_element_76],
  ["number element", 77, number_element_77],
  ["number element", 78, number_element_78],
  ["number element", 79, number_element_79],
  ["number element", 80, number_element_80],
  ["number element", 81, number_element_81],
  ["number element", 82, number_element_82],
  ["number element", 83, number_element_83],
  ["number element", 84, number_element_84],
  ["number element", 85, number_element_85],
  ["number element", 86, number_element_86],
  ["number element", 87, number_element_87],
  ["number element", 88, number_element_88],
  ["number element", 89, number_element_89],
  ["number element", 90, number_element_90],
  ["number element", 91, number_element_91],
  ["number element", 92, number_element_92],
  ["number element", 93, number_element_93],
  ["number element", 94, number_element_94],
  ["number element", 95, number_element_95],
  ["number element", 96, number_element_96],
  ["number element", 97, number_element_97],
  ["number element", 98, number_element_98],
  ["number element", 99, number_element_99],
  ["number element", 100, number_element_100],
  ["number element", 101, number_element_101],
  ["number field", 0, number_field_0],
  ["number field", 1, number_field_1],
  ["number field", 2, number_field_2],
  ["number field", 3, number_field_3],
  ["number field", 4, number_field_4],
  ["number field", 5, number_field_5],
  ["number field", 6, number_field_6],
  ["number field", 7, number_field_7],
  ["number field", 8, number_field_8],
  ["number field", 9, number_field_9],
  ["number field", 10, number_field_10],
  ["number field", 11, number_field_11],
  ["number field", 12, number_field_12],
  ["number field", 13, number_field_13],
  ["number field", 14, number_field_14],
  ["number field", 15, number_field_15],
  ["number field", 16, number_field_16],
  ["number field", 17, number_field_17],
  ["number field", 18, number_field_18],
  ["number field", 19, number_field_19],
  ["number field", 20, number_field_20],
  ["number field", 21, number_field_21],
  ["number field", 22, number_field_22],
  ["number field", 23, number_field_23],
  ["number field", 24, number_field_24],
  ["number field", 25, number_field_25],
  ["number field", 26, number_field_26],
  ["number field", 27, number_field_27],
  ["number field", 28, number_field_28],
  ["number field", 29, number_field_29],
  ["number field", 30, number_field_30],
  ["number field", 31, number_field_31],
  ["number field", 32, number_field_32],
  ["number field", 33, number_field_33],
  ["number field", 34, number_field_34],
  ["number field", 35, number_field_35],
  ["number field", 36, number_field_36],
  ["number field", 37, number_field_37],
  ["number field", 38, number_field_38],
  ["number field", 39, number_field_39],
  ["number field", 40, number_field_40],
  ["number field", 41, number_field_41],
  ["number field", 42, number_field_42],
  ["number field", 43, number_field_43],
  ["number field", 44, number_field_44],
  ["number field", 45, number_field_45],
  ["number field", 46, number_field_46],
  ["number field", 47, number_field_47],
  ["number field", 48, number_field_48],
  ["number field", 49, number_field_49],
  ["number field", 50, number_field_50],
  ["number field", 51, number_field_51],
  ["number field", 52, number_field_52],
  ["number field", 53, number_field_53],
  ["number field", 54, number_field_54],
  ["number field", 55, number_field_55],
  ["number field", 56, number_field_56],
  ["number field", 57, number_field_57],
  ["number field", 58, number_field_58],
  ["number field", 59, number_field_59],
  ["number field", 60, number_field_60],
  ["number field", 61, number_field_61],
  ["number field", 62, number_field_62],
  ["number field", 63, number_field_63],
  ["number field", 64, number_field_64],
  ["number field", 65, number_field_65],
  ["number field", 66, number_field_66],
  ["number field", 67, number_field_67],
  ["number field", 68, number_field_68],
  ["number field", 69, number_field_69],
  ["number field", 70, number_field_70],
  ["number field", 71, number_field_71],
  ["number field", 72, number_field_72],
  ["number field", 73, number_field_73],
  ["number field", 74, number_field_74],
  ["number field", 75, number_field_75],
  ["number field", 76, number_field_76],
  ["number field", 77, number_field_77],
  ["number field", 78, number_field_78],
  ["number field", 79, number_field_79],
  ["number field", 80, number_field_80],
  ["number field", 81, number_field_81],
  ["number field", 82, number_field_82],
  ["number field", 83, number_field_83],
  ["number field", 84, number_field_84],
  ["number field", 85, number_field_85],
  ["number field", 86, number_field_86],
  ["number field", 87, number_field_87],
  ["number field", 88, number_field_88],
  ["number field", 89, number_field_89],
  ["number field", 90, number_field_90],
  ["number field", 91, number_field_91],
  ["number field", 92, number_field_92],
  ["number field", 93, number_field_93],
  ["number field", 94, number_field_94],
  ["number field", 95, number_field_95],
  ["number field", 96, number_field_96],
  ["number field", 97, number_field_97],
  ["number field", 98, number_field_98],
  ["number field", 99, number_field_99],
  ["number field", 100, number_field_100],
  ["number field", 101, number_field_101],
  ["number local", 0, number_local_0],
  ["number local", 1, number_local_1],
  ["number local", 2, number_local_2],
  ["number local", 3, number_local_3],
  ["number local", 4, number_local_4],
  ["number local", 5, number_local_5],
  ["number local", 6, number_local_6],
  ["number local", 7, number_local_7],
  ["number local", 8, number_local_8],
  ["number local", 9, number_local_9],
  ["number local", 10, number_local_10],
  ["number local", 11, number_local_11],
  ["number local", 12, number_local_12],
  ["number local", 13, number_local_13],
  ["number local", 14, number_local_14],
  ["number local", 15, number_local_15],
  ["number local", 16, number_local_16],
  ["number local", 17, number_local_17],
  ["number local", 18, number_local_18],
  ["number local", 19, number_local_19],
  ["number local", 20, number_local_20],
  ["number local", 21, number_local_21],
  ["number local", 22, number_local_22],
  ["number local", 23, number_local_23],
  ["number local", 24, number_local_24],
  ["number local", 25, number_local_25],
  ["number local", 26, number_local_26],
  ["number local", 27, number_local_27],
  ["number local", 28, number_local_28],
  ["number local", 29, number_local_29],
  ["number local", 30, number_local_30],
  ["number local", 31, number_local_31],
  ["number local", 32, number_local_32],
  ["number local", 33, number_local_33],
  ["number local", 34, number_local_34],
  ["number local", 35, number_local_35],
  ["number local", 36, number_local_36],
  ["number local", 37, number_local_37],
  ["number local", 38, number_local_38],
  ["number local", 39, number_local_39],
  ["number local", 40, number_local_40],
  ["number local", 41, number_local_41],
  ["number local", 42, number_local_42],
  ["number local", 43, number_local_43],
  ["number local", 44, number_local_44],
  ["number local", 45, number_local_45],
  ["number local", 46, number_local_46],
  ["number local", 47, number_local_47],
  ["number local", 48, number_local_48],
  ["number local", 49, number_local_49],
  ["number local", 50, number_local_50],
  ["number local", 51, number_local_51],
  ["number local", 52, number_local_52],
  ["number local", 53, number_local_53],
  ["number local", 54, number_local_54],
  ["number local", 55, number_local_55],
  ["number local", 56, number_local_56],
  ["number local", 57, number_local_57],
  ["number local", 58, number_local_58],
  ["number local", 59, number_local_59],
  ["number local", 60, number_local_60],
  ["number local", 61, number_local_61],
  ["number local", 62, number_local_62],
  ["number local", 63, number_local_63],
  ["number local", 64, number_local_64],
  ["number local", 65, number_local_65],
  ["number local", 66, number_local_66],
  ["number local", 67, number_local_67],
  ["number local", 68, number_local_68],
  ["number local", 69, number_local_69],
  ["number local", 70, number_local_70],
  ["number local", 71, number_local_71],
  ["number local", 72, number_local_72],
  ["number local", 73, number_local_73],
  ["number local", 74, number_local_74],
  ["number local", 75, number_local_75],
  ["number local", 76, number_local_76],
  ["number local", 77, number_local_77],
  ["number local", 78, number_local_78],
  ["number local", 79, number_local_79],
  ["number local", 80, number_local_80],
  ["number local", 81, number_local_81],
  ["number local", 82, number_local_82],
  ["number local", 83, number_local_83],
  ["number local", 84, number_local_84],
  ["number local", 85, number_local_85],
  ["number local", 86, number_local_86],
  ["number local", 87, number_local_87],
  ["number local", 88, number_local_88],
  ["number local", 89, number_local_89],
  ["number local", 90, number_local_90],
  ["number local", 91, number_local_91],
  ["number local", 92, number_local_92],
  ["number local", 93, number_local_93],
  ["number local", 94, number_local_94],
  ["number local", 95, number_local_95],
  ["number local", 96, number_local_96],
  ["number local", 97, number_local_97],
  ["number local", 98, number_local_98],
  ["number local", 99, number_local_99],
  ["number local", 100, number_local_100],
  ["number local", 101, number_local_101],
  ["string param", 0, string_param_0],
  ["string param", 1, string_param_1],
  ["string param", 2, string_param_2],
  ["string param", 3, string_param_3],
  ["string param", 4, string_param_4],
  ["string param", 5, string_param_5],
  ["string param", 6, string_param_6],
  ["string param", 7, string_param_7],
  ["string param", 8, string_param_8],
  ["string param", 9, string_param_9],
  ["string param", 10, string_param_10],
  ["string param", 11, string_param_11],
  ["string param", 12, string_param_12],
  ["string param", 13, string_param_13],
  ["string param", 14, string_param_14],
  ["string param", 15, string_param_15],
  ["string param", 16, string_param_16],
  ["string param", 17, string_param_17],
  ["string param", 18, string_param_18],
  ["string param", 19, string_param_19],
  ["string param", 20, string_param_20],
  ["string param", 21, string_param_21],
  ["string param", 22, string_param_22],
  ["string param", 23, string_param_23],
  ["string param", 24, string_param_24],
  ["string param", 25, string_param_25],
  ["string param", 26, string_param_26],
  ["string param", 27, string_param_27],
  ["string param", 28, string_param_28],
  ["string param", 29, string_param_29],
  ["string param", 30, string_param_30],
  ["string param", 31, string_param_31],
  ["string param", 32, string_param_32],
  ["string param", 33, string_param_33],
  ["string param", 34, string_param_34],
  ["string param", 35, string_param_35],
  ["string param", 36, string_param_36],
  ["string param", 37, string_param_37],
  ["string param", 38, string_param_38],
  ["string param", 39, string_param_39],
  ["string param", 40, string_param_40],
  ["string param", 41, string_param_41],
  ["string param", 42, string_param_42],
  ["string param", 43, string_param_43],
  ["string param", 44, string_param_44],
  ["string param", 45, string_param_45],
  ["string param", 46, string_param_46],
  ["string param", 47, string_param_47],
  ["string param", 48, string_param_48],
  ["string param", 49, string_param_49],
  ["string param", 50, string_param_50],
  ["string param", 51, string_param_51],
  ["string param", 52, string_param_52],
  ["string param", 53, string_param_53],
  ["string param", 54, string_param_54],
  ["string param", 55, string_param_55],
  ["string param", 56, string_param_56],
  ["string param", 57, string_param_57],
  ["string param", 58, string_param_58],
  ["string param", 59, string_param_59],
  ["string param", 60, string_param_60],
  ["string param", 61, string_param_61],
  ["string param", 62, string_param_62],
  ["string param", 63, string_param_63],
  ["string param", 64, string_param_64],
  ["string param", 65, string_param_65],
  ["string param", 66, string_param_66],
  ["string param", 67, string_param_67],
  ["string param", 68, string_param_68],
  ["string param", 69, string_param_69],
  ["string param", 70, string_param_70],
  ["string param", 71, string_param_71],
  ["string param", 72, string_param_72],
  ["string param", 73, string_param_73],
  ["string param", 74, string_param_74],
  ["string param", 75, string_param_75],
  ["string param", 76, string_param_76],
  ["string param", 77, string_param_77],
  ["string param", 78, string_param_78],
  ["string param", 79, string_param_79],
  ["string param", 80, string_param_80],
  ["string param", 81, string_param_81],
  ["string param", 82, string_param_82],
  ["string param", 83, string_param_83],
  ["string param", 84, string_param_84],
  ["string param", 85, string_param_85],
  ["string param", 86, string_param_86],
  ["string param", 87, string_param_87],
  ["string param", 88, string_param_88],
  ["string param", 89, string_param_89],
  ["string param", 90, string_param_90],
  ["string param", 91, string_param_91],
  ["string param", 92, string_param_92],
  ["string param", 93, string_param_93],
  ["string param", 94, string_param_94],
  ["string param", 95, string_param_95],
  ["string param", 96, string_param_96],
  ["string param", 97, string_param_97],
  ["string param", 98, string_param_98],
  ["string param", 99, string_param_99],
  ["string param", 100, string_param_100],
  ["string param", 101, string_param_101],
  ["string module", 0, string_module_0],
  ["string module", 1, string_module_1],
  ["string module", 2, string_module_2],
  ["string module", 3, string_module_3],
  ["string module", 4, string_module_4],
  ["string module", 5, string_module_5],
  ["string module", 6, string_module_6],
  ["string module", 7, string_module_7],
  ["string module", 8, string_module_8],
  ["string module", 9, string_module_9],
  ["string module", 10, string_module_10],
  ["string module", 11, string_module_11],
  ["string module", 12, string_module_12],
  ["string module", 13, string_module_13],
  ["string module", 14, string_module_14],
  ["string module", 15, string_module_15],
  ["string module", 16, string_module_16],
  ["string module", 17, string_module_17],
  ["string module", 18, string_module_18],
  ["string module", 19, string_module_19],
  ["string module", 20, string_module_20],
  ["string module", 21, string_module_21],
  ["string module", 22, string_module_22],
  ["string module", 23, string_module_23],
  ["string module", 24, string_module_24],
  ["string module", 25, string_module_25],
  ["string module", 26, string_module_26],
  ["string module", 27, string_module_27],
  ["string module", 28, string_module_28],
  ["string module", 29, string_module_29],
  ["string module", 30, string_module_30],
  ["string module", 31, string_module_31],
  ["string module", 32, string_module_32],
  ["string module", 33, string_module_33],
  ["string module", 34, string_module_34],
  ["string module", 35, string_module_35],
  ["string module", 36, string_module_36],
  ["string module", 37, string_module_37],
  ["string module", 38, string_module_38],
  ["string module", 39, string_module_39],
  ["string module", 40, string_module_40],
  ["string module", 41, string_module_41],
  ["string module", 42, string_module_42],
  ["string module", 43, string_module_43],
  ["string module", 44, string_module_44],
  ["string module", 45, string_module_45],
  ["string module", 46, string_module_46],
  ["string module", 47, string_module_47],
  ["string module", 48, string_module_48],
  ["string module", 49, string_module_49],
  ["string module", 50, string_module_50],
  ["string module", 51, string_module_51],
  ["string module", 52, string_module_52],
  ["string module", 53, string_module_53],
  ["string module", 54, string_module_54],
  ["string module", 55, string_module_55],
  ["string module", 56, string_module_56],
  ["string module", 57, string_module_57],
  ["string module", 58, string_module_58],
  ["string module", 59, string_module_59],
  ["string module", 60, string_module_60],
  ["string module", 61, string_module_61],
  ["string module", 62, string_module_62],
  ["string module", 63, string_module_63],
  ["string module", 64, string_module_64],
  ["string module", 65, string_module_65],
  ["string module", 66, string_module_66],
  ["string module", 67, string_module_67],
  ["string module", 68, string_module_68],
  ["string module", 69, string_module_69],
  ["string module", 70, string_module_70],
  ["string module", 71, string_module_71],
  ["string module", 72, string_module_72],
  ["string module", 73, string_module_73],
  ["string module", 74, string_module_74],
  ["string module", 75, string_module_75],
  ["string module", 76, string_module_76],
  ["string module", 77, string_module_77],
  ["string module", 78, string_module_78],
  ["string module", 79, string_module_79],
  ["string module", 80, string_module_80],
  ["string module", 81, string_module_81],
  ["string module", 82, string_module_82],
  ["string module", 83, string_module_83],
  ["string module", 84, string_module_84],
  ["string module", 85, string_module_85],
  ["string module", 86, string_module_86],
  ["string module", 87, string_module_87],
  ["string module", 88, string_module_88],
  ["string module", 89, string_module_89],
  ["string module", 90, string_module_90],
  ["string module", 91, string_module_91],
  ["string module", 92, string_module_92],
  ["string module", 93, string_module_93],
  ["string module", 94, string_module_94],
  ["string module", 95, string_module_95],
  ["string module", 96, string_module_96],
  ["string module", 97, string_module_97],
  ["string module", 98, string_module_98],
  ["string module", 99, string_module_99],
  ["string module", 100, string_module_100],
  ["string module", 101, string_module_101],
  ["string element", 0, string_element_0],
  ["string element", 1, string_element_1],
  ["string element", 2, string_element_2],
  ["string element", 3, string_element_3],
  ["string element", 4, string_element_4],
  ["string element", 5, string_element_5],
  ["string element", 6, string_element_6],
  ["string element", 7, string_element_7],
  ["string element", 8, string_element_8],
  ["string element", 9, string_element_9],
  ["string element", 10, string_element_10],
  ["string element", 11, string_element_11],
  ["string element", 12, string_element_12],
  ["string element", 13, string_element_13],
  ["string element", 14, string_element_14],
  ["string element", 15, string_element_15],
  ["string element", 16, string_element_16],
  ["string element", 17, string_element_17],
  ["string element", 18, string_element_18],
  ["string element", 19, string_element_19],
  ["string element", 20, string_element_20],
  ["string element", 21, string_element_21],
  ["string element", 22, string_element_22],
  ["string element", 23, string_element_23],
  ["string element", 24, string_element_24],
  ["string element", 25, string_element_25],
  ["string element", 26, string_element_26],
  ["string element", 27, string_element_27],
  ["string element", 28, string_element_28],
  ["string element", 29, string_element_29],
  ["string element", 30, string_element_30],
  ["string element", 31, string_element_31],
  ["string element", 32, string_element_32],
  ["string element", 33, string_element_33],
  ["string element", 34, string_element_34],
  ["string element", 35, string_element_35],
  ["string element", 36, string_element_36],
  ["string element", 37, string_element_37],
  ["string element", 38, string_element_38],
  ["string element", 39, string_element_39],
  ["string element", 40, string_element_40],
  ["string element", 41, string_element_41],
  ["string element", 42, string_element_42],
  ["string element", 43, string_element_43],
  ["string element", 44, string_element_44],
  ["string element", 45, string_element_45],
  ["string element", 46, string_element_46],
  ["string element", 47, string_element_47],
  ["string element", 48, string_element_48],
  ["string element", 49, string_element_49],
  ["string element", 50, string_element_50],
  ["string element", 51, string_element_51],
  ["string element", 52, string_element_52],
  ["string element", 53, string_element_53],
  ["string element", 54, string_element_54],
  ["string element", 55, string_element_55],
  ["string element", 56, string_element_56],
  ["string element", 57, string_element_57],
  ["string element", 58, string_element_58],
  ["string element", 59, string_element_59],
  ["string element", 60, string_element_60],
  ["string element", 61, string_element_61],
  ["string element", 62, string_element_62],
  ["string element", 63, string_element_63],
  ["string element", 64, string_element_64],
  ["string element", 65, string_element_65],
  ["string element", 66, string_element_66],
  ["string element", 67, string_element_67],
  ["string element", 68, string_element_68],
  ["string element", 69, string_element_69],
  ["string element", 70, string_element_70],
  ["string element", 71, string_element_71],
  ["string element", 72, string_element_72],
  ["string element", 73, string_element_73],
  ["string element", 74, string_element_74],
  ["string element", 75, string_element_75],
  ["string element", 76, string_element_76],
  ["string element", 77, string_element_77],
  ["string element", 78, string_element_78],
  ["string element", 79, string_element_79],
  ["string element", 80, string_element_80],
  ["string element", 81, string_element_81],
  ["string element", 82, string_element_82],
  ["string element", 83, string_element_83],
  ["string element", 84, string_element_84],
  ["string element", 85, string_element_85],
  ["string element", 86, string_element_86],
  ["string element", 87, string_element_87],
  ["string element", 88, string_element_88],
  ["string element", 89, string_element_89],
  ["string element", 90, string_element_90],
  ["string element", 91, string_element_91],
  ["string element", 92, string_element_92],
  ["string element", 93, string_element_93],
  ["string element", 94, string_element_94],
  ["string element", 95, string_element_95],
  ["string element", 96, string_element_96],
  ["string element", 97, string_element_97],
  ["string element", 98, string_element_98],
  ["string element", 99, string_element_99],
  ["string element", 100, string_element_100],
  ["string element", 101, string_element_101],
  ["string field", 0, string_field_0],
  ["string field", 1, string_field_1],
  ["string field", 2, string_field_2],
  ["string field", 3, string_field_3],
  ["string field", 4, string_field_4],
  ["string field", 5, string_field_5],
  ["string field", 6, string_field_6],
  ["string field", 7, string_field_7],
  ["string field", 8, string_field_8],
  ["string field", 9, string_field_9],
  ["string field", 10, string_field_10],
  ["string field", 11, string_field_11],
  ["string field", 12, string_field_12],
  ["string field", 13, string_field_13],
  ["string field", 14, string_field_14],
  ["string field", 15, string_field_15],
  ["string field", 16, string_field_16],
  ["string field", 17, string_field_17],
  ["string field", 18, string_field_18],
  ["string field", 19, string_field_19],
  ["string field", 20, string_field_20],
  ["string field", 21, string_field_21],
  ["string field", 22, string_field_22],
  ["string field", 23, string_field_23],
  ["string field", 24, string_field_24],
  ["string field", 25, string_field_25],
  ["string field", 26, string_field_26],
  ["string field", 27, string_field_27],
  ["string field", 28, string_field_28],
  ["string field", 29, string_field_29],
  ["string field", 30, string_field_30],
  ["string field", 31, string_field_31],
  ["string field", 32, string_field_32],
  ["string field", 33, string_field_33],
  ["string field", 34, string_field_34],
  ["string field", 35, string_field_35],
  ["string field", 36, string_field_36],
  ["string field", 37, string_field_37],
  ["string field", 38, string_field_38],
  ["string field", 39, string_field_39],
  ["string field", 40, string_field_40],
  ["string field", 41, string_field_41],
  ["string field", 42, string_field_42],
  ["string field", 43, string_field_43],
  ["string field", 44, string_field_44],
  ["string field", 45, string_field_45],
  ["string field", 46, string_field_46],
  ["string field", 47, string_field_47],
  ["string field", 48, string_field_48],
  ["string field", 49, string_field_49],
  ["string field", 50, string_field_50],
  ["string field", 51, string_field_51],
  ["string field", 52, string_field_52],
  ["string field", 53, string_field_53],
  ["string field", 54, string_field_54],
  ["string field", 55, string_field_55],
  ["string field", 56, string_field_56],
  ["string field", 57, string_field_57],
  ["string field", 58, string_field_58],
  ["string field", 59, string_field_59],
  ["string field", 60, string_field_60],
  ["string field", 61, string_field_61],
  ["string field", 62, string_field_62],
  ["string field", 63, string_field_63],
  ["string field", 64, string_field_64],
  ["string field", 65, string_field_65],
  ["string field", 66, string_field_66],
  ["string field", 67, string_field_67],
  ["string field", 68, string_field_68],
  ["string field", 69, string_field_69],
  ["string field", 70, string_field_70],
  ["string field", 71, string_field_71],
  ["string field", 72, string_field_72],
  ["string field", 73, string_field_73],
  ["string field", 74, string_field_74],
  ["string field", 75, string_field_75],
  ["string field", 76, string_field_76],
  ["string field", 77, string_field_77],
  ["string field", 78, string_field_78],
  ["string field", 79, string_field_79],
  ["string field", 80, string_field_80],
  ["string field", 81, string_field_81],
  ["string field", 82, string_field_82],
  ["string field", 83, string_field_83],
  ["string field", 84, string_field_84],
  ["string field", 85, string_field_85],
  ["string field", 86, string_field_86],
  ["string field", 87, string_field_87],
  ["string field", 88, string_field_88],
  ["string field", 89, string_field_89],
  ["string field", 90, string_field_90],
  ["string field", 91, string_field_91],
  ["string field", 92, string_field_92],
  ["string field", 93, string_field_93],
  ["string field", 94, string_field_94],
  ["string field", 95, string_field_95],
  ["string field", 96, string_field_96],
  ["string field", 97, string_field_97],
  ["string field", 98, string_field_98],
  ["string field", 99, string_field_99],
  ["string field", 100, string_field_100],
  ["string field", 101, string_field_101],
  ["string local", 0, string_local_0],
  ["string local", 1, string_local_1],
  ["string local", 2, string_local_2],
  ["string local", 3, string_local_3],
  ["string local", 4, string_local_4],
  ["string local", 5, string_local_5],
  ["string local", 6, string_local_6],
  ["string local", 7, string_local_7],
  ["string local", 8, string_local_8],
  ["string local", 9, string_local_9],
  ["string local", 10, string_local_10],
  ["string local", 11, string_local_11],
  ["string local", 12, string_local_12],
  ["string local", 13, string_local_13],
  ["string local", 14, string_local_14],
  ["string local", 15, string_local_15],
  ["string local", 16, string_local_16],
  ["string local", 17, string_local_17],
  ["string local", 18, string_local_18],
  ["string local", 19, string_local_19],
  ["string local", 20, string_local_20],
  ["string local", 21, string_local_21],
  ["string local", 22, string_local_22],
  ["string local", 23, string_local_23],
  ["string local", 24, string_local_24],
  ["string local", 25, string_local_25],
  ["string local", 26, string_local_26],
  ["string local", 27, string_local_27],
  ["string local", 28, string_local_28],
  ["string local", 29, string_local_29],
  ["string local", 30, string_local_30],
  ["string local", 31, string_local_31],
  ["string local", 32, string_local_32],
  ["string local", 33, string_local_33],
  ["string local", 34, string_local_34],
  ["string local", 35, string_local_35],
  ["string local", 36, string_local_36],
  ["string local", 37, string_local_37],
  ["string local", 38, string_local_38],
  ["string local", 39, string_local_39],
  ["string local", 40, string_local_40],
  ["string local", 41, string_local_41],
  ["string local", 42, string_local_42],
  ["string local", 43, string_local_43],
  ["string local", 44, string_local_44],
  ["string local", 45, string_local_45],
  ["string local", 46, string_local_46],
  ["string local", 47, string_local_47],
  ["string local", 48, string_local_48],
  ["string local", 49, string_local_49],
  ["string local", 50, string_local_50],
  ["string local", 51, string_local_51],
  ["string local", 52, string_local_52],
  ["string local", 53, string_local_53],
  ["string local", 54, string_local_54],
  ["string local", 55, string_local_55],
  ["string local", 56, string_local_56],
  ["string local", 57, string_local_57],
  ["string local", 58, string_local_58],
  ["string local", 59, string_local_59],
  ["string local", 60, string_local_60],
  ["string local", 61, string_local_61],
  ["string local", 62, string_local_62],
  ["string local", 63, string_local_63],
  ["string local", 64, string_local_64],
  ["string local", 65, string_local_65],
  ["string local", 66, string_local_66],
  ["string local", 67, string_local_67],
  ["string local", 68, string_local_68],
  ["string local", 69, string_local_69],
  ["string local", 70, string_local_70],
  ["string local", 71, string_local_71],
  ["string local", 72, string_local_72],
  ["string local", 73, string_local_73],
  ["string local", 74, string_local_74],
  ["string local", 75, string_local_75],
  ["string local", 76, string_local_76],
  ["string local", 77, string_local_77],
  ["string local", 78, string_local_78],
  ["string local", 79, string_local_79],
  ["string local", 80, string_local_80],
  ["string local", 81, string_local_81],
  ["string local", 82, string_local_82],
  ["string local", 83, string_local_83],
  ["string local", 84, string_local_84],
  ["string local", 85, string_local_85],
  ["string local", 86, string_local_86],
  ["string local", 87, string_local_87],
  ["string local", 88, string_local_88],
  ["string local", 89, string_local_89],
  ["string local", 90, string_local_90],
  ["string local", 91, string_local_91],
  ["string local", 92, string_local_92],
  ["string local", 93, string_local_93],
  ["string local", 94, string_local_94],
  ["string local", 95, string_local_95],
  ["string local", 96, string_local_96],
  ["string local", 97, string_local_97],
  ["string local", 98, string_local_98],
  ["string local", 99, string_local_99],
  ["string local", 100, string_local_100],
  ["string local", 101, string_local_101],
  ["boolean param", 0, boolean_param_0],
  ["boolean param", 1, boolean_param_1],
  ["boolean param", 2, boolean_param_2],
  ["boolean param", 3, boolean_param_3],
  ["boolean param", 4, boolean_param_4],
  ["boolean param", 5, boolean_param_5],
  ["boolean param", 6, boolean_param_6],
  ["boolean param", 7, boolean_param_7],
  ["boolean param", 8, boolean_param_8],
  ["boolean param", 9, boolean_param_9],
  ["boolean param", 10, boolean_param_10],
  ["boolean param", 11, boolean_param_11],
  ["boolean param", 12, boolean_param_12],
  ["boolean param", 13, boolean_param_13],
  ["boolean param", 14, boolean_param_14],
  ["boolean param", 15, boolean_param_15],
  ["boolean param", 16, boolean_param_16],
  ["boolean param", 17, boolean_param_17],
  ["boolean param", 18, boolean_param_18],
  ["boolean param", 19, boolean_param_19],
  ["boolean param", 20, boolean_param_20],
  ["boolean param", 21, boolean_param_21],
  ["boolean param", 22, boolean_param_22],
  ["boolean param", 23, boolean_param_23],
  ["boolean param", 24, boolean_param_24],
  ["boolean param", 25, boolean_param_25],
  ["boolean param", 26, boolean_param_26],
  ["boolean param", 27, boolean_param_27],
  ["boolean param", 28, boolean_param_28],
  ["boolean param", 29, boolean_param_29],
  ["boolean param", 30, boolean_param_30],
  ["boolean param", 31, boolean_param_31],
  ["boolean param", 32, boolean_param_32],
  ["boolean param", 33, boolean_param_33],
  ["boolean param", 34, boolean_param_34],
  ["boolean param", 35, boolean_param_35],
  ["boolean param", 36, boolean_param_36],
  ["boolean param", 37, boolean_param_37],
  ["boolean param", 38, boolean_param_38],
  ["boolean param", 39, boolean_param_39],
  ["boolean param", 40, boolean_param_40],
  ["boolean param", 41, boolean_param_41],
  ["boolean param", 42, boolean_param_42],
  ["boolean param", 43, boolean_param_43],
  ["boolean param", 44, boolean_param_44],
  ["boolean param", 45, boolean_param_45],
  ["boolean param", 46, boolean_param_46],
  ["boolean param", 47, boolean_param_47],
  ["boolean param", 48, boolean_param_48],
  ["boolean param", 49, boolean_param_49],
  ["boolean param", 50, boolean_param_50],
  ["boolean param", 51, boolean_param_51],
  ["boolean param", 52, boolean_param_52],
  ["boolean param", 53, boolean_param_53],
  ["boolean param", 54, boolean_param_54],
  ["boolean param", 55, boolean_param_55],
  ["boolean param", 56, boolean_param_56],
  ["boolean param", 57, boolean_param_57],
  ["boolean param", 58, boolean_param_58],
  ["boolean param", 59, boolean_param_59],
  ["boolean param", 60, boolean_param_60],
  ["boolean param", 61, boolean_param_61],
  ["boolean param", 62, boolean_param_62],
  ["boolean param", 63, boolean_param_63],
  ["boolean param", 64, boolean_param_64],
  ["boolean param", 65, boolean_param_65],
  ["boolean param", 66, boolean_param_66],
  ["boolean param", 67, boolean_param_67],
  ["boolean param", 68, boolean_param_68],
  ["boolean param", 69, boolean_param_69],
  ["boolean param", 70, boolean_param_70],
  ["boolean param", 71, boolean_param_71],
  ["boolean param", 72, boolean_param_72],
  ["boolean param", 73, boolean_param_73],
  ["boolean param", 74, boolean_param_74],
  ["boolean param", 75, boolean_param_75],
  ["boolean param", 76, boolean_param_76],
  ["boolean param", 77, boolean_param_77],
  ["boolean param", 78, boolean_param_78],
  ["boolean param", 79, boolean_param_79],
  ["boolean param", 80, boolean_param_80],
  ["boolean param", 81, boolean_param_81],
  ["boolean param", 82, boolean_param_82],
  ["boolean param", 83, boolean_param_83],
  ["boolean param", 84, boolean_param_84],
  ["boolean param", 85, boolean_param_85],
  ["boolean param", 86, boolean_param_86],
  ["boolean param", 87, boolean_param_87],
  ["boolean param", 88, boolean_param_88],
  ["boolean param", 89, boolean_param_89],
  ["boolean param", 90, boolean_param_90],
  ["boolean param", 91, boolean_param_91],
  ["boolean param", 92, boolean_param_92],
  ["boolean param", 93, boolean_param_93],
  ["boolean param", 94, boolean_param_94],
  ["boolean param", 95, boolean_param_95],
  ["boolean param", 96, boolean_param_96],
  ["boolean param", 97, boolean_param_97],
  ["boolean param", 98, boolean_param_98],
  ["boolean param", 99, boolean_param_99],
  ["boolean param", 100, boolean_param_100],
  ["boolean param", 101, boolean_param_101],
  ["boolean module", 0, boolean_module_0],
  ["boolean module", 1, boolean_module_1],
  ["boolean module", 2, boolean_module_2],
  ["boolean module", 3, boolean_module_3],
  ["boolean module", 4, boolean_module_4],
  ["boolean module", 5, boolean_module_5],
  ["boolean module", 6, boolean_module_6],
  ["boolean module", 7, boolean_module_7],
  ["boolean module", 8, boolean_module_8],
  ["boolean module", 9, boolean_module_9],
  ["boolean module", 10, boolean_module_10],
  ["boolean module", 11, boolean_module_11],
  ["boolean module", 12, boolean_module_12],
  ["boolean module", 13, boolean_module_13],
  ["boolean module", 14, boolean_module_14],
  ["boolean module", 15, boolean_module_15],
  ["boolean module", 16, boolean_module_16],
  ["boolean module", 17, boolean_module_17],
  ["boolean module", 18, boolean_module_18],
  ["boolean module", 19, boolean_module_19],
  ["boolean module", 20, boolean_module_20],
  ["boolean module", 21, boolean_module_21],
  ["boolean module", 22, boolean_module_22],
  ["boolean module", 23, boolean_module_23],
  ["boolean module", 24, boolean_module_24],
  ["boolean module", 25, boolean_module_25],
  ["boolean module", 26, boolean_module_26],
  ["boolean module", 27, boolean_module_27],
  ["boolean module", 28, boolean_module_28],
  ["boolean module", 29, boolean_module_29],
  ["boolean module", 30, boolean_module_30],
  ["boolean module", 31, boolean_module_31],
  ["boolean module", 32, boolean_module_32],
  ["boolean module", 33, boolean_module_33],
  ["boolean module", 34, boolean_module_34],
  ["boolean module", 35, boolean_module_35],
  ["boolean module", 36, boolean_module_36],
  ["boolean module", 37, boolean_module_37],
  ["boolean module", 38, boolean_module_38],
  ["boolean module", 39, boolean_module_39],
  ["boolean module", 40, boolean_module_40],
  ["boolean module", 41, boolean_module_41],
  ["boolean module", 42, boolean_module_42],
  ["boolean module", 43, boolean_module_43],
  ["boolean module", 44, boolean_module_44],
  ["boolean module", 45, boolean_module_45],
  ["boolean module", 46, boolean_module_46],
  ["boolean module", 47, boolean_module_47],
  ["boolean module", 48, boolean_module_48],
  ["boolean module", 49, boolean_module_49],
  ["boolean module", 50, boolean_module_50],
  ["boolean module", 51, boolean_module_51],
  ["boolean module", 52, boolean_module_52],
  ["boolean module", 53, boolean_module_53],
  ["boolean module", 54, boolean_module_54],
  ["boolean module", 55, boolean_module_55],
  ["boolean module", 56, boolean_module_56],
  ["boolean module", 57, boolean_module_57],
  ["boolean module", 58, boolean_module_58],
  ["boolean module", 59, boolean_module_59],
  ["boolean module", 60, boolean_module_60],
  ["boolean module", 61, boolean_module_61],
  ["boolean module", 62, boolean_module_62],
  ["boolean module", 63, boolean_module_63],
  ["boolean module", 64, boolean_module_64],
  ["boolean module", 65, boolean_module_65],
  ["boolean module", 66, boolean_module_66],
  ["boolean module", 67, boolean_module_67],
  ["boolean module", 68, boolean_module_68],
  ["boolean module", 69, boolean_module_69],
  ["boolean module", 70, boolean_module_70],
  ["boolean module", 71, boolean_module_71],
  ["boolean module", 72, boolean_module_72],
  ["boolean module", 73, boolean_module_73],
  ["boolean module", 74, boolean_module_74],
  ["boolean module", 75, boolean_module_75],
  ["boolean module", 76, boolean_module_76],
  ["boolean module", 77, boolean_module_77],
  ["boolean module", 78, boolean_module_78],
  ["boolean module", 79, boolean_module_79],
  ["boolean module", 80, boolean_module_80],
  ["boolean module", 81, boolean_module_81],
  ["boolean module", 82, boolean_module_82],
  ["boolean module", 83, boolean_module_83],
  ["boolean module", 84, boolean_module_84],
  ["boolean module", 85, boolean_module_85],
  ["boolean module", 86, boolean_module_86],
  ["boolean module", 87, boolean_module_87],
  ["boolean module", 88, boolean_module_88],
  ["boolean module", 89, boolean_module_89],
  ["boolean module", 90, boolean_module_90],
  ["boolean module", 91, boolean_module_91],
  ["boolean module", 92, boolean_module_92],
  ["boolean module", 93, boolean_module_93],
  ["boolean module", 94, boolean_module_94],
  ["boolean module", 95, boolean_module_95],
  ["boolean module", 96, boolean_module_96],
  ["boolean module", 97, boolean_module_97],
  ["boolean module", 98, boolean_module_98],
  ["boolean module", 99, boolean_module_99],
  ["boolean module", 100, boolean_module_100],
  ["boolean module", 101, boolean_module_101],
  ["boolean element", 0, boolean_element_0],
  ["boolean element", 1, boolean_element_1],
  ["boolean element", 2, boolean_element_2],
  ["boolean element", 3, boolean_element_3],
  ["boolean element", 4, boolean_element_4],
  ["boolean element", 5, boolean_element_5],
  ["boolean element", 6, boolean_element_6],
  ["boolean element", 7, boolean_element_7],
  ["boolean element", 8, boolean_element_8],
  ["boolean element", 9, boolean_element_9],
  ["boolean element", 10, boolean_element_10],
  ["boolean element", 11, boolean_element_11],
  ["boolean element", 12, boolean_element_12],
  ["boolean element", 13, boolean_element_13],
  ["boolean element", 14, boolean_element_14],
  ["boolean element", 15, boolean_element_15],
  ["boolean element", 16, boolean_element_16],
  ["boolean element", 17, boolean_element_17],
  ["boolean element", 18, boolean_element_18],
  ["boolean element", 19, boolean_element_19],
  ["boolean element", 20, boolean_element_20],
  ["boolean element", 21, boolean_element_21],
  ["boolean element", 22, boolean_element_22],
  ["boolean element", 23, boolean_element_23],
  ["boolean element", 24, boolean_element_24],
  ["boolean element", 25, boolean_element_25],
  ["boolean element", 26, boolean_element_26],
  ["boolean element", 27, boolean_element_27],
  ["boolean element", 28, boolean_element_28],
  ["boolean element", 29, boolean_element_29],
  ["boolean element", 30, boolean_element_30],
  ["boolean element", 31, boolean_element_31],
  ["boolean element", 32, boolean_element_32],
  ["boolean element", 33, boolean_element_33],
  ["boolean element", 34, boolean_element_34],
  ["boolean element", 35, boolean_element_35],
  ["boolean element", 36, boolean_element_36],
  ["boolean element", 37, boolean_element_37],
  ["boolean element", 38, boolean_element_38],
  ["boolean element", 39, boolean_element_39],
  ["boolean element", 40, boolean_element_40],
  ["boolean element", 41, boolean_element_41],
  ["boolean element", 42, boolean_element_42],
  ["boolean element", 43, boolean_element_43],
  ["boolean element", 44, boolean_element_44],
  ["boolean element", 45, boolean_element_45],
  ["boolean element", 46, boolean_element_46],
  ["boolean element", 47, boolean_element_47],
  ["boolean element", 48, boolean_element_48],
  ["boolean element", 49, boolean_element_49],
  ["boolean element", 50, boolean_element_50],
  ["boolean element", 51, boolean_element_51],
  ["boolean element", 52, boolean_element_52],
  ["boolean element", 53, boolean_element_53],
  ["boolean element", 54, boolean_element_54],
  ["boolean element", 55, boolean_element_55],
  ["boolean element", 56, boolean_element_56],
  ["boolean element", 57, boolean_element_57],
  ["boolean element", 58, boolean_element_58],
  ["boolean element", 59, boolean_element_59],
  ["boolean element", 60, boolean_element_60],
  ["boolean element", 61, boolean_element_61],
  ["boolean element", 62, boolean_element_62],
  ["boolean element", 63, boolean_element_63],
  ["boolean element", 64, boolean_element_64],
  ["boolean element", 65, boolean_element_65],
  ["boolean element", 66, boolean_element_66],
  ["boolean element", 67, boolean_element_67],
  ["boolean element", 68, boolean_element_68],
  ["boolean element", 69, boolean_element_69],
  ["boolean element", 70, boolean_element_70],
  ["boolean element", 71, boolean_element_71],
  ["boolean element", 72, boolean_element_72],
  ["boolean element", 73, boolean_element_73],
  ["boolean element", 74, boolean_element_74],
  ["boolean element", 75, boolean_element_75],
  ["boolean element", 76, boolean_element_76],
  ["boolean element", 77, boolean_element_77],
  ["boolean element", 78, boolean_element_78],
  ["boolean element", 79, boolean_element_79],
  ["boolean element", 80, boolean_element_80],
  ["boolean element", 81, boolean_element_81],
  ["boolean element", 82, boolean_element_82],
  ["boolean element", 83, boolean_element_83],
  ["boolean element", 84, boolean_element_84],
  ["boolean element", 85, boolean_element_85],
  ["boolean element", 86, boolean_element_86],
  ["boolean element", 87, boolean_element_87],
  ["boolean element", 88, boolean_element_88],
  ["boolean element", 89, boolean_element_89],
  ["boolean element", 90, boolean_element_90],
  ["boolean element", 91, boolean_element_91],
  ["boolean element", 92, boolean_element_92],
  ["boolean element", 93, boolean_element_93],
  ["boolean element", 94, boolean_element_94],
  ["boolean element", 95, boolean_element_95],
  ["boolean element", 96, boolean_element_96],
  ["boolean element", 97, boolean_element_97],
  ["boolean element", 98, boolean_element_98],
  ["boolean element", 99, boolean_element_99],
  ["boolean element", 100, boolean_element_100],
  ["boolean element", 101, boolean_element_101],
  ["boolean field", 0, boolean_field_0],
  ["boolean field", 1, boolean_field_1],
  ["boolean field", 2, boolean_field_2],
  ["boolean field", 3, boolean_field_3],
  ["boolean field", 4, boolean_field_4],
  ["boolean field", 5, boolean_field_5],
  ["boolean field", 6, boolean_field_6],
  ["boolean field", 7, boolean_field_7],
  ["boolean field", 8, boolean_field_8],
  ["boolean field", 9, boolean_field_9],
  ["boolean field", 10, boolean_field_10],
  ["boolean field", 11, boolean_field_11],
  ["boolean field", 12, boolean_field_12],
  ["boolean field", 13, boolean_field_13],
  ["boolean field", 14, boolean_field_14],
  ["boolean field", 15, boolean_field_15],
  ["boolean field", 16, boolean_field_16],
  ["boolean field", 17, boolean_field_17],
  ["boolean field", 18, boolean_field_18],
  ["boolean field", 19, boolean_field_19],
  ["boolean field", 20, boolean_field_20],
  ["boolean field", 21, boolean_field_21],
  ["boolean field", 22, boolean_field_22],
  ["boolean field", 23, boolean_field_23],
  ["boolean field", 24, boolean_field_24],
  ["boolean field", 25, boolean_field_25],
  ["boolean field", 26, boolean_field_26],
  ["boolean field", 27, boolean_field_27],
  ["boolean field", 28, boolean_field_28],
  ["boolean field", 29, boolean_field_29],
  ["boolean field", 30, boolean_field_30],
  ["boolean field", 31, boolean_field_31],
  ["boolean field", 32, boolean_field_32],
  ["boolean field", 33, boolean_field_33],
  ["boolean field", 34, boolean_field_34],
  ["boolean field", 35, boolean_field_35],
  ["boolean field", 36, boolean_field_36],
  ["boolean field", 37, boolean_field_37],
  ["boolean field", 38, boolean_field_38],
  ["boolean field", 39, boolean_field_39],
  ["boolean field", 40, boolean_field_40],
  ["boolean field", 41, boolean_field_41],
  ["boolean field", 42, boolean_field_42],
  ["boolean field", 43, boolean_field_43],
  ["boolean field", 44, boolean_field_44],
  ["boolean field", 45, boolean_field_45],
  ["boolean field", 46, boolean_field_46],
  ["boolean field", 47, boolean_field_47],
  ["boolean field", 48, boolean_field_48],
  ["boolean field", 49, boolean_field_49],
  ["boolean field", 50, boolean_field_50],
  ["boolean field", 51, boolean_field_51],
  ["boolean field", 52, boolean_field_52],
  ["boolean field", 53, boolean_field_53],
  ["boolean field", 54, boolean_field_54],
  ["boolean field", 55, boolean_field_55],
  ["boolean field", 56, boolean_field_56],
  ["boolean field", 57, boolean_field_57],
  ["boolean field", 58, boolean_field_58],
  ["boolean field", 59, boolean_field_59],
  ["boolean field", 60, boolean_field_60],
  ["boolean field", 61, boolean_field_61],
  ["boolean field", 62, boolean_field_62],
  ["boolean field", 63, boolean_field_63],
  ["boolean field", 64, boolean_field_64],
  ["boolean field", 65, boolean_field_65],
  ["boolean field", 66, boolean_field_66],
  ["boolean field", 67, boolean_field_67],
  ["boolean field", 68, boolean_field_68],
  ["boolean field", 69, boolean_field_69],
  ["boolean field", 70, boolean_field_70],
  ["boolean field", 71, boolean_field_71],
  ["boolean field", 72, boolean_field_72],
  ["boolean field", 73, boolean_field_73],
  ["boolean field", 74, boolean_field_74],
  ["boolean field", 75, boolean_field_75],
  ["boolean field", 76, boolean_field_76],
  ["boolean field", 77, boolean_field_77],
  ["boolean field", 78, boolean_field_78],
  ["boolean field", 79, boolean_field_79],
  ["boolean field", 80, boolean_field_80],
  ["boolean field", 81, boolean_field_81],
  ["boolean field", 82, boolean_field_82],
  ["boolean field", 83, boolean_field_83],
  ["boolean field", 84, boolean_field_84],
  ["boolean field", 85, boolean_field_85],
  ["boolean field", 86, boolean_field_86],
  ["boolean field", 87, boolean_field_87],
  ["boolean field", 88, boolean_field_88],
  ["boolean field", 89, boolean_field_89],
  ["boolean field", 90, boolean_field_90],
  ["boolean field", 91, boolean_field_91],
  ["boolean field", 92, boolean_field_92],
  ["boolean field", 93, boolean_field_93],
  ["boolean field", 94, boolean_field_94],
  ["boolean field", 95, boolean_field_95],
  ["boolean field", 96, boolean_field_96],
  ["boolean field", 97, boolean_field_97],
  ["boolean field", 98, boolean_field_98],
  ["boolean field", 99, boolean_field_99],
  ["boolean field", 100, boolean_field_100],
  ["boolean field", 101, boolean_field_101],
  ["boolean local", 0, boolean_local_0],
  ["boolean local", 1, boolean_local_1],
  ["boolean local", 2, boolean_local_2],
  ["boolean local", 3, boolean_local_3],
  ["boolean local", 4, boolean_local_4],
  ["boolean local", 5, boolean_local_5],
  ["boolean local", 6, boolean_local_6],
  ["boolean local", 7, boolean_local_7],
  ["boolean local", 8, boolean_local_8],
  ["boolean local", 9, boolean_local_9],
  ["boolean local", 10, boolean_local_10],
  ["boolean local", 11, boolean_local_11],
  ["boolean local", 12, boolean_local_12],
  ["boolean local", 13, boolean_local_13],
  ["boolean local", 14, boolean_local_14],
  ["boolean local", 15, boolean_local_15],
  ["boolean local", 16, boolean_local_16],
  ["boolean local", 17, boolean_local_17],
  ["boolean local", 18, boolean_local_18],
  ["boolean local", 19, boolean_local_19],
  ["boolean local", 20, boolean_local_20],
  ["boolean local", 21, boolean_local_21],
  ["boolean local", 22, boolean_local_22],
  ["boolean local", 23, boolean_local_23],
  ["boolean local", 24, boolean_local_24],
  ["boolean local", 25, boolean_local_25],
  ["boolean local", 26, boolean_local_26],
  ["boolean local", 27, boolean_local_27],
  ["boolean local", 28, boolean_local_28],
  ["boolean local", 29, boolean_local_29],
  ["boolean local", 30, boolean_local_30],
  ["boolean local", 31, boolean_local_31],
  ["boolean local", 32, boolean_local_32],
  ["boolean local", 33, boolean_local_33],
  ["boolean local", 34, boolean_local_34],
  ["boolean local", 35, boolean_local_35],
  ["boolean local", 36, boolean_local_36],
  ["boolean local", 37, boolean_local_37],
  ["boolean local", 38, boolean_local_38],
  ["boolean local", 39, boolean_local_39],
  ["boolean local", 40, boolean_local_40],
  ["boolean local", 41, boolean_local_41],
  ["boolean local", 42, boolean_local_42],
  ["boolean local", 43, boolean_local_43],
  ["boolean local", 44, boolean_local_44],
  ["boolean local", 45, boolean_local_45],
  ["boolean local", 46, boolean_local_46],
  ["boolean local", 47, boolean_local_47],
  ["boolean local", 48, boolean_local_48],
  ["boolean local", 49, boolean_local_49],
  ["boolean local", 50, boolean_local_50],
  ["boolean local", 51, boolean_local_51],
  ["boolean local", 52, boolean_local_52],
  ["boolean local", 53, boolean_local_53],
  ["boolean local", 54, boolean_local_54],
  ["boolean local", 55, boolean_local_55],
  ["boolean local", 56, boolean_local_56],
  ["boolean local", 57, boolean_local_57],
  ["boolean local", 58, boolean_local_58],
  ["boolean local", 59, boolean_local_59],
  ["boolean local", 60, boolean_local_60],
  ["boolean local", 61, boolean_local_61],
  ["boolean local", 62, boolean_local_62],
  ["boolean local", 63, boolean_local_63],
  ["boolean local", 64, boolean_local_64],
  ["boolean local", 65, boolean_local_65],
  ["boolean local", 66, boolean_local_66],
  ["boolean local", 67, boolean_local_67],
  ["boolean local", 68, boolean_local_68],
  ["boolean local", 69, boolean_local_69],
  ["boolean local", 70, boolean_local_70],
  ["boolean local", 71, boolean_local_71],
  ["boolean local", 72, boolean_local_72],
  ["boolean local", 73, boolean_local_73],
  ["boolean local", 74, boolean_local_74],
  ["boolean local", 75, boolean_local_75],
  ["boolean local", 76, boolean_local_76],
  ["boolean local", 77, boolean_local_77],
  ["boolean local", 78, boolean_local_78],
  ["boolean local", 79, boolean_local_79],
  ["boolean local", 80, boolean_local_80],
  ["boolean local", 81, boolean_local_81],
  ["boolean local", 82, boolean_local_82],
  ["boolean local", 83, boolean_local_83],
  ["boolean local", 84, boolean_local_84],
  ["boolean local", 85, boolean_local_85],
  ["boolean local", 86, boolean_local_86],
  ["boolean local", 87, boolean_local_87],
  ["boolean local", 88, boolean_local_88],
  ["boolean local", 89, boolean_local_89],
  ["boolean local", 90, boolean_local_90],
  ["boolean local", 91, boolean_local_91],
  ["boolean local", 92, boolean_local_92],
  ["boolean local", 93, boolean_local_93],
  ["boolean local", 94, boolean_local_94],
  ["boolean local", 95, boolean_local_95],
  ["boolean local", 96, boolean_local_96],
  ["boolean local", 97, boolean_local_97],
  ["boolean local", 98, boolean_local_98],
  ["boolean local", 99, boolean_local_99],
  ["boolean local", 100, boolean_local_100],
  ["boolean local", 101, boolean_local_101],
  ["any param", 0, any_param_0],
  ["any param", 1, any_param_1],
  ["any param", 2, any_param_2],
  ["any param", 3, any_param_3],
  ["any param", 4, any_param_4],
  ["any param", 5, any_param_5],
  ["any param", 6, any_param_6],
  ["any param", 7, any_param_7],
  ["any param", 8, any_param_8],
  ["any param", 9, any_param_9],
  ["any param", 10, any_param_10],
  ["any param", 11, any_param_11],
  ["any param", 12, any_param_12],
  ["any param", 13, any_param_13],
  ["any param", 14, any_param_14],
  ["any param", 15, any_param_15],
  ["any param", 16, any_param_16],
  ["any param", 17, any_param_17],
  ["any param", 18, any_param_18],
  ["any param", 19, any_param_19],
  ["any param", 20, any_param_20],
  ["any param", 21, any_param_21],
  ["any param", 22, any_param_22],
  ["any param", 23, any_param_23],
  ["any param", 24, any_param_24],
  ["any param", 25, any_param_25],
  ["any param", 26, any_param_26],
  ["any param", 27, any_param_27],
  ["any param", 28, any_param_28],
  ["any param", 29, any_param_29],
  ["any param", 30, any_param_30],
  ["any param", 31, any_param_31],
  ["any param", 32, any_param_32],
  ["any param", 33, any_param_33],
  ["any param", 34, any_param_34],
  ["any param", 35, any_param_35],
  ["any param", 36, any_param_36],
  ["any param", 37, any_param_37],
  ["any param", 38, any_param_38],
  ["any param", 39, any_param_39],
  ["any param", 40, any_param_40],
  ["any param", 41, any_param_41],
  ["any param", 42, any_param_42],
  ["any param", 43, any_param_43],
  ["any param", 44, any_param_44],
  ["any param", 45, any_param_45],
  ["any param", 46, any_param_46],
  ["any param", 47, any_param_47],
  ["any param", 48, any_param_48],
  ["any param", 49, any_param_49],
  ["any param", 50, any_param_50],
  ["any param", 51, any_param_51],
  ["any param", 52, any_param_52],
  ["any param", 53, any_param_53],
  ["any param", 54, any_param_54],
  ["any param", 55, any_param_55],
  ["any param", 56, any_param_56],
  ["any param", 57, any_param_57],
  ["any param", 58, any_param_58],
  ["any param", 59, any_param_59],
  ["any param", 60, any_param_60],
  ["any param", 61, any_param_61],
  ["any param", 62, any_param_62],
  ["any param", 63, any_param_63],
  ["any param", 64, any_param_64],
  ["any param", 65, any_param_65],
  ["any param", 66, any_param_66],
  ["any param", 67, any_param_67],
  ["any param", 68, any_param_68],
  ["any param", 69, any_param_69],
  ["any param", 70, any_param_70],
  ["any param", 71, any_param_71],
  ["any param", 72, any_param_72],
  ["any param", 73, any_param_73],
  ["any param", 74, any_param_74],
  ["any param", 75, any_param_75],
  ["any param", 76, any_param_76],
  ["any param", 77, any_param_77],
  ["any param", 78, any_param_78],
  ["any param", 79, any_param_79],
  ["any param", 80, any_param_80],
  ["any param", 81, any_param_81],
  ["any param", 82, any_param_82],
  ["any param", 83, any_param_83],
  ["any param", 84, any_param_84],
  ["any param", 85, any_param_85],
  ["any param", 86, any_param_86],
  ["any param", 87, any_param_87],
  ["any param", 88, any_param_88],
  ["any param", 89, any_param_89],
  ["any param", 90, any_param_90],
  ["any param", 91, any_param_91],
  ["any param", 92, any_param_92],
  ["any param", 93, any_param_93],
  ["any param", 94, any_param_94],
  ["any param", 95, any_param_95],
  ["any param", 96, any_param_96],
  ["any param", 97, any_param_97],
  ["any param", 98, any_param_98],
  ["any param", 99, any_param_99],
  ["any param", 100, any_param_100],
  ["any param", 101, any_param_101],
  ["any module", 0, any_module_0],
  ["any module", 1, any_module_1],
  ["any module", 2, any_module_2],
  ["any module", 3, any_module_3],
  ["any module", 4, any_module_4],
  ["any module", 5, any_module_5],
  ["any module", 6, any_module_6],
  ["any module", 7, any_module_7],
  ["any module", 8, any_module_8],
  ["any module", 9, any_module_9],
  ["any module", 10, any_module_10],
  ["any module", 11, any_module_11],
  ["any module", 12, any_module_12],
  ["any module", 13, any_module_13],
  ["any module", 14, any_module_14],
  ["any module", 15, any_module_15],
  ["any module", 16, any_module_16],
  ["any module", 17, any_module_17],
  ["any module", 18, any_module_18],
  ["any module", 19, any_module_19],
  ["any module", 20, any_module_20],
  ["any module", 21, any_module_21],
  ["any module", 22, any_module_22],
  ["any module", 23, any_module_23],
  ["any module", 24, any_module_24],
  ["any module", 25, any_module_25],
  ["any module", 26, any_module_26],
  ["any module", 27, any_module_27],
  ["any module", 28, any_module_28],
  ["any module", 29, any_module_29],
  ["any module", 30, any_module_30],
  ["any module", 31, any_module_31],
  ["any module", 32, any_module_32],
  ["any module", 33, any_module_33],
  ["any module", 34, any_module_34],
  ["any module", 35, any_module_35],
  ["any module", 36, any_module_36],
  ["any module", 37, any_module_37],
  ["any module", 38, any_module_38],
  ["any module", 39, any_module_39],
  ["any module", 40, any_module_40],
  ["any module", 41, any_module_41],
  ["any module", 42, any_module_42],
  ["any module", 43, any_module_43],
  ["any module", 44, any_module_44],
  ["any module", 45, any_module_45],
  ["any module", 46, any_module_46],
  ["any module", 47, any_module_47],
  ["any module", 48, any_module_48],
  ["any module", 49, any_module_49],
  ["any module", 50, any_module_50],
  ["any module", 51, any_module_51],
  ["any module", 52, any_module_52],
  ["any module", 53, any_module_53],
  ["any module", 54, any_module_54],
  ["any module", 55, any_module_55],
  ["any module", 56, any_module_56],
  ["any module", 57, any_module_57],
  ["any module", 58, any_module_58],
  ["any module", 59, any_module_59],
  ["any module", 60, any_module_60],
  ["any module", 61, any_module_61],
  ["any module", 62, any_module_62],
  ["any module", 63, any_module_63],
  ["any module", 64, any_module_64],
  ["any module", 65, any_module_65],
  ["any module", 66, any_module_66],
  ["any module", 67, any_module_67],
  ["any module", 68, any_module_68],
  ["any module", 69, any_module_69],
  ["any module", 70, any_module_70],
  ["any module", 71, any_module_71],
  ["any module", 72, any_module_72],
  ["any module", 73, any_module_73],
  ["any module", 74, any_module_74],
  ["any module", 75, any_module_75],
  ["any module", 76, any_module_76],
  ["any module", 77, any_module_77],
  ["any module", 78, any_module_78],
  ["any module", 79, any_module_79],
  ["any module", 80, any_module_80],
  ["any module", 81, any_module_81],
  ["any module", 82, any_module_82],
  ["any module", 83, any_module_83],
  ["any module", 84, any_module_84],
  ["any module", 85, any_module_85],
  ["any module", 86, any_module_86],
  ["any module", 87, any_module_87],
  ["any module", 88, any_module_88],
  ["any module", 89, any_module_89],
  ["any module", 90, any_module_90],
  ["any module", 91, any_module_91],
  ["any module", 92, any_module_92],
  ["any module", 93, any_module_93],
  ["any module", 94, any_module_94],
  ["any module", 95, any_module_95],
  ["any module", 96, any_module_96],
  ["any module", 97, any_module_97],
  ["any module", 98, any_module_98],
  ["any module", 99, any_module_99],
  ["any module", 100, any_module_100],
  ["any module", 101, any_module_101],
  ["any element", 0, any_element_0],
  ["any element", 1, any_element_1],
  ["any element", 2, any_element_2],
  ["any element", 3, any_element_3],
  ["any element", 4, any_element_4],
  ["any element", 5, any_element_5],
  ["any element", 6, any_element_6],
  ["any element", 7, any_element_7],
  ["any element", 8, any_element_8],
  ["any element", 9, any_element_9],
  ["any element", 10, any_element_10],
  ["any element", 11, any_element_11],
  ["any element", 12, any_element_12],
  ["any element", 13, any_element_13],
  ["any element", 14, any_element_14],
  ["any element", 15, any_element_15],
  ["any element", 16, any_element_16],
  ["any element", 17, any_element_17],
  ["any element", 18, any_element_18],
  ["any element", 19, any_element_19],
  ["any element", 20, any_element_20],
  ["any element", 21, any_element_21],
  ["any element", 22, any_element_22],
  ["any element", 23, any_element_23],
  ["any element", 24, any_element_24],
  ["any element", 25, any_element_25],
  ["any element", 26, any_element_26],
  ["any element", 27, any_element_27],
  ["any element", 28, any_element_28],
  ["any element", 29, any_element_29],
  ["any element", 30, any_element_30],
  ["any element", 31, any_element_31],
  ["any element", 32, any_element_32],
  ["any element", 33, any_element_33],
  ["any element", 34, any_element_34],
  ["any element", 35, any_element_35],
  ["any element", 36, any_element_36],
  ["any element", 37, any_element_37],
  ["any element", 38, any_element_38],
  ["any element", 39, any_element_39],
  ["any element", 40, any_element_40],
  ["any element", 41, any_element_41],
  ["any element", 42, any_element_42],
  ["any element", 43, any_element_43],
  ["any element", 44, any_element_44],
  ["any element", 45, any_element_45],
  ["any element", 46, any_element_46],
  ["any element", 47, any_element_47],
  ["any element", 48, any_element_48],
  ["any element", 49, any_element_49],
  ["any element", 50, any_element_50],
  ["any element", 51, any_element_51],
  ["any element", 52, any_element_52],
  ["any element", 53, any_element_53],
  ["any element", 54, any_element_54],
  ["any element", 55, any_element_55],
  ["any element", 56, any_element_56],
  ["any element", 57, any_element_57],
  ["any element", 58, any_element_58],
  ["any element", 59, any_element_59],
  ["any element", 60, any_element_60],
  ["any element", 61, any_element_61],
  ["any element", 62, any_element_62],
  ["any element", 63, any_element_63],
  ["any element", 64, any_element_64],
  ["any element", 65, any_element_65],
  ["any element", 66, any_element_66],
  ["any element", 67, any_element_67],
  ["any element", 68, any_element_68],
  ["any element", 69, any_element_69],
  ["any element", 70, any_element_70],
  ["any element", 71, any_element_71],
  ["any element", 72, any_element_72],
  ["any element", 73, any_element_73],
  ["any element", 74, any_element_74],
  ["any element", 75, any_element_75],
  ["any element", 76, any_element_76],
  ["any element", 77, any_element_77],
  ["any element", 78, any_element_78],
  ["any element", 79, any_element_79],
  ["any element", 80, any_element_80],
  ["any element", 81, any_element_81],
  ["any element", 82, any_element_82],
  ["any element", 83, any_element_83],
  ["any element", 84, any_element_84],
  ["any element", 85, any_element_85],
  ["any element", 86, any_element_86],
  ["any element", 87, any_element_87],
  ["any element", 88, any_element_88],
  ["any element", 89, any_element_89],
  ["any element", 90, any_element_90],
  ["any element", 91, any_element_91],
  ["any element", 92, any_element_92],
  ["any element", 93, any_element_93],
  ["any element", 94, any_element_94],
  ["any element", 95, any_element_95],
  ["any element", 96, any_element_96],
  ["any element", 97, any_element_97],
  ["any element", 98, any_element_98],
  ["any element", 99, any_element_99],
  ["any element", 100, any_element_100],
  ["any element", 101, any_element_101],
  ["any field", 0, any_field_0],
  ["any field", 1, any_field_1],
  ["any field", 2, any_field_2],
  ["any field", 3, any_field_3],
  ["any field", 4, any_field_4],
  ["any field", 5, any_field_5],
  ["any field", 6, any_field_6],
  ["any field", 7, any_field_7],
  ["any field", 8, any_field_8],
  ["any field", 9, any_field_9],
  ["any field", 10, any_field_10],
  ["any field", 11, any_field_11],
  ["any field", 12, any_field_12],
  ["any field", 13, any_field_13],
  ["any field", 14, any_field_14],
  ["any field", 15, any_field_15],
  ["any field", 16, any_field_16],
  ["any field", 17, any_field_17],
  ["any field", 18, any_field_18],
  ["any field", 19, any_field_19],
  ["any field", 20, any_field_20],
  ["any field", 21, any_field_21],
  ["any field", 22, any_field_22],
  ["any field", 23, any_field_23],
  ["any field", 24, any_field_24],
  ["any field", 25, any_field_25],
  ["any field", 26, any_field_26],
  ["any field", 27, any_field_27],
  ["any field", 28, any_field_28],
  ["any field", 29, any_field_29],
  ["any field", 30, any_field_30],
  ["any field", 31, any_field_31],
  ["any field", 32, any_field_32],
  ["any field", 33, any_field_33],
  ["any field", 34, any_field_34],
  ["any field", 35, any_field_35],
  ["any field", 36, any_field_36],
  ["any field", 37, any_field_37],
  ["any field", 38, any_field_38],
  ["any field", 39, any_field_39],
  ["any field", 40, any_field_40],
  ["any field", 41, any_field_41],
  ["any field", 42, any_field_42],
  ["any field", 43, any_field_43],
  ["any field", 44, any_field_44],
  ["any field", 45, any_field_45],
  ["any field", 46, any_field_46],
  ["any field", 47, any_field_47],
  ["any field", 48, any_field_48],
  ["any field", 49, any_field_49],
  ["any field", 50, any_field_50],
  ["any field", 51, any_field_51],
  ["any field", 52, any_field_52],
  ["any field", 53, any_field_53],
  ["any field", 54, any_field_54],
  ["any field", 55, any_field_55],
  ["any field", 56, any_field_56],
  ["any field", 57, any_field_57],
  ["any field", 58, any_field_58],
  ["any field", 59, any_field_59],
  ["any field", 60, any_field_60],
  ["any field", 61, any_field_61],
  ["any field", 62, any_field_62],
  ["any field", 63, any_field_63],
  ["any field", 64, any_field_64],
  ["any field", 65, any_field_65],
  ["any field", 66, any_field_66],
  ["any field", 67, any_field_67],
  ["any field", 68, any_field_68],
  ["any field", 69, any_field_69],
  ["any field", 70, any_field_70],
  ["any field", 71, any_field_71],
  ["any field", 72, any_field_72],
  ["any field", 73, any_field_73],
  ["any field", 74, any_field_74],
  ["any field", 75, any_field_75],
  ["any field", 76, any_field_76],
  ["any field", 77, any_field_77],
  ["any field", 78, any_field_78],
  ["any field", 79, any_field_79],
  ["any field", 80, any_field_80],
  ["any field", 81, any_field_81],
  ["any field", 82, any_field_82],
  ["any field", 83, any_field_83],
  ["any field", 84, any_field_84],
  ["any field", 85, any_field_85],
  ["any field", 86, any_field_86],
  ["any field", 87, any_field_87],
  ["any field", 88, any_field_88],
  ["any field", 89, any_field_89],
  ["any field", 90, any_field_90],
  ["any field", 91, any_field_91],
  ["any field", 92, any_field_92],
  ["any field", 93, any_field_93],
  ["any field", 94, any_field_94],
  ["any field", 95, any_field_95],
  ["any field", 96, any_field_96],
  ["any field", 97, any_field_97],
  ["any field", 98, any_field_98],
  ["any field", 99, any_field_99],
  ["any field", 100, any_field_100],
  ["any field", 101, any_field_101],
  ["any local", 0, any_local_0],
  ["any local", 1, any_local_1],
  ["any local", 2, any_local_2],
  ["any local", 3, any_local_3],
  ["any local", 4, any_local_4],
  ["any local", 5, any_local_5],
  ["any local", 6, any_local_6],
  ["any local", 7, any_local_7],
  ["any local", 8, any_local_8],
  ["any local", 9, any_local_9],
  ["any local", 10, any_local_10],
  ["any local", 11, any_local_11],
  ["any local", 12, any_local_12],
  ["any local", 13, any_local_13],
  ["any local", 14, any_local_14],
  ["any local", 15, any_local_15],
  ["any local", 16, any_local_16],
  ["any local", 17, any_local_17],
  ["any local", 18, any_local_18],
  ["any local", 19, any_local_19],
  ["any local", 20, any_local_20],
  ["any local", 21, any_local_21],
  ["any local", 22, any_local_22],
  ["any local", 23, any_local_23],
  ["any local", 24, any_local_24],
  ["any local", 25, any_local_25],
  ["any local", 26, any_local_26],
  ["any local", 27, any_local_27],
  ["any local", 28, any_local_28],
  ["any local", 29, any_local_29],
  ["any local", 30, any_local_30],
  ["any local", 31, any_local_31],
  ["any local", 32, any_local_32],
  ["any local", 33, any_local_33],
  ["any local", 34, any_local_34],
  ["any local", 35, any_local_35],
  ["any local", 36, any_local_36],
  ["any local", 37, any_local_37],
  ["any local", 38, any_local_38],
  ["any local", 39, any_local_39],
  ["any local", 40, any_local_40],
  ["any local", 41, any_local_41],
  ["any local", 42, any_local_42],
  ["any local", 43, any_local_43],
  ["any local", 44, any_local_44],
  ["any local", 45, any_local_45],
  ["any local", 46, any_local_46],
  ["any local", 47, any_local_47],
  ["any local", 48, any_local_48],
  ["any local", 49, any_local_49],
  ["any local", 50, any_local_50],
  ["any local", 51, any_local_51],
  ["any local", 52, any_local_52],
  ["any local", 53, any_local_53],
  ["any local", 54, any_local_54],
  ["any local", 55, any_local_55],
  ["any local", 56, any_local_56],
  ["any local", 57, any_local_57],
  ["any local", 58, any_local_58],
  ["any local", 59, any_local_59],
  ["any local", 60, any_local_60],
  ["any local", 61, any_local_61],
  ["any local", 62, any_local_62],
  ["any local", 63, any_local_63],
  ["any local", 64, any_local_64],
  ["any local", 65, any_local_65],
  ["any local", 66, any_local_66],
  ["any local", 67, any_local_67],
  ["any local", 68, any_local_68],
  ["any local", 69, any_local_69],
  ["any local", 70, any_local_70],
  ["any local", 71, any_local_71],
  ["any local", 72, any_local_72],
  ["any local", 73, any_local_73],
  ["any local", 74, any_local_74],
  ["any local", 75, any_local_75],
  ["any local", 76, any_local_76],
  ["any local", 77, any_local_77],
  ["any local", 78, any_local_78],
  ["any local", 79, any_local_79],
  ["any local", 80, any_local_80],
  ["any local", 81, any_local_81],
  ["any local", 82, any_local_82],
  ["any local", 83, any_local_83],
  ["any local", 84, any_local_84],
  ["any local", 85, any_local_85],
  ["any local", 86, any_local_86],
  ["any local", 87, any_local_87],
  ["any local", 88, any_local_88],
  ["any local", 89, any_local_89],
  ["any local", 90, any_local_90],
  ["any local", 91, any_local_91],
  ["any local", 92, any_local_92],
  ["any local", 93, any_local_93],
  ["any local", 94, any_local_94],
  ["any local", 95, any_local_95],
  ["any local", 96, any_local_96],
  ["any local", 97, any_local_97],
  ["any local", 98, any_local_98],
  ["any local", 99, any_local_99],
  ["any local", 100, any_local_100],
  ["any local", 101, any_local_101],
];
const text = (v: any): string => { try { return typeof v + " " + String(v); } catch { return typeof v; } };
const values: [string, () => any][] = [["object", object], ["hinted", hinted], ["symbol", () => Symbol("s")], ["seven", () => 7], ["text", () => "7x"], ["nothing", () => undefined]];
const nameOf = (value: number, call: number): string => `${values[value][0]} | ${calls[call][0]} | ${forms[calls[call][1]]}`;
const groupOf = (call: number): number => calls[call][1];
const groups = forms.length;
function runOne(value: number, call: number): void {
  const v = values[value][1](), f = calls[call][2];
  mod_number = v; list_number[0] = v; rec_number.f = v;
  mod_string = v; list_string[0] = v; rec_string.f = v;
  mod_boolean = v; list_boolean[0] = v; rec_boolean.f = v;
  mod_any = v; list_any[0] = v; rec_any.f = v;
  log = [];
  let result = "";
  try { result = text(f(v)); } catch (e) { result = "throws " + (e as Error).name; }
  console.log(`${nameOf(value, call)} | ${result} | ${log.join(" ")} |`);
}
// A form that ends the process does not end the others: each form runs in a process of its own.
import { spawnSync } from "node:child_process";
const last = process.argv[process.argv.length - 1];
const child = (arg: string): { out: string; bad: string } => {
  const node = process.execPath.endsWith("node");
  const r = spawnSync(process.execPath, node ? ["--no-warnings", "--experimental-strip-types", process.argv[1], arg] : [arg], { encoding: "utf8" });
  return { out: r.stdout ?? "", bad: r.signal ? String(r.signal) : r.status ? "exit " + r.status : "" };
};
if (/^\d+(:\d+)*$/.test(last)) {
  const [group, value, call] = last.split(":").map(Number);
  if (value !== undefined) runOne(value, call);
  else for (let v = 0; v < values.length; v++) for (let c = 0; c < calls.length; c++) if (groupOf(c) === group) runOne(v, c);
} else {
  for (let g = 0; g < groups; g++) {
    const all = child(String(g));
    if (all.bad === "") { process.stdout.write(all.out); continue; }
    for (let v = 0; v < values.length; v++) for (let c = 0; c < calls.length; c++) if (groupOf(c) === g) {
      const one = child(g + ":" + v + ":" + c);
      process.stdout.write(one.bad === "" ? one.out : nameOf(v, c) + " | CRASH " + one.bad + " | |\n");
    }
  }
  console.log("done 1");
}

