// perry-test: run-timeout=100
// The bytes of each section of an executable with 120 concatenations (ELF64).
import { readFileSync } from "node:fs";
const words: string[] = ["a", "bcd", "efghij"], nums: number[] = [1, 20.5, 3000000]; let sum = 0;
function f0(i: number): string { return "k0-" + nums[i]; }
function f1(i: number): string { return nums[i] + "-u1"; }
function f2(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f3(i: number): string { return `k3:${words[i]}`; }
function f4(i: number): string { return `${words[i]}/4/${nums[i]}`; }
function f5(i: number): string { return "k5-" + nums[i]; }
function f6(i: number): string { return nums[i] + "-u6"; }
function f7(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f8(i: number): string { return `k8:${words[i]}`; }
function f9(i: number): string { return `${words[i]}/9/${nums[i]}`; }
function f10(i: number): string { return "k10-" + nums[i]; }
function f11(i: number): string { return nums[i] + "-u11"; }
function f12(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f13(i: number): string { return `k13:${words[i]}`; }
function f14(i: number): string { return `${words[i]}/14/${nums[i]}`; }
function f15(i: number): string { return "k15-" + nums[i]; }
function f16(i: number): string { return nums[i] + "-u16"; }
function f17(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f18(i: number): string { return `k18:${words[i]}`; }
function f19(i: number): string { return `${words[i]}/19/${nums[i]}`; }
function f20(i: number): string { return "k20-" + nums[i]; }
function f21(i: number): string { return nums[i] + "-u21"; }
function f22(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f23(i: number): string { return `k23:${words[i]}`; }
function f24(i: number): string { return `${words[i]}/24/${nums[i]}`; }
function f25(i: number): string { return "k25-" + nums[i]; }
function f26(i: number): string { return nums[i] + "-u26"; }
function f27(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f28(i: number): string { return `k28:${words[i]}`; }
function f29(i: number): string { return `${words[i]}/29/${nums[i]}`; }
function f30(i: number): string { return "k30-" + nums[i]; }
function f31(i: number): string { return nums[i] + "-u31"; }
function f32(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f33(i: number): string { return `k33:${words[i]}`; }
function f34(i: number): string { return `${words[i]}/34/${nums[i]}`; }
function f35(i: number): string { return "k35-" + nums[i]; }
function f36(i: number): string { return nums[i] + "-u36"; }
function f37(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f38(i: number): string { return `k38:${words[i]}`; }
function f39(i: number): string { return `${words[i]}/39/${nums[i]}`; }
function f40(i: number): string { return "k40-" + nums[i]; }
function f41(i: number): string { return nums[i] + "-u41"; }
function f42(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f43(i: number): string { return `k43:${words[i]}`; }
function f44(i: number): string { return `${words[i]}/44/${nums[i]}`; }
function f45(i: number): string { return "k45-" + nums[i]; }
function f46(i: number): string { return nums[i] + "-u46"; }
function f47(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f48(i: number): string { return `k48:${words[i]}`; }
function f49(i: number): string { return `${words[i]}/49/${nums[i]}`; }
function f50(i: number): string { return "k50-" + nums[i]; }
function f51(i: number): string { return nums[i] + "-u51"; }
function f52(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f53(i: number): string { return `k53:${words[i]}`; }
function f54(i: number): string { return `${words[i]}/54/${nums[i]}`; }
function f55(i: number): string { return "k55-" + nums[i]; }
function f56(i: number): string { return nums[i] + "-u56"; }
function f57(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f58(i: number): string { return `k58:${words[i]}`; }
function f59(i: number): string { return `${words[i]}/59/${nums[i]}`; }
function f60(i: number): string { return "k60-" + nums[i]; }
function f61(i: number): string { return nums[i] + "-u61"; }
function f62(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f63(i: number): string { return `k63:${words[i]}`; }
function f64(i: number): string { return `${words[i]}/64/${nums[i]}`; }
function f65(i: number): string { return "k65-" + nums[i]; }
function f66(i: number): string { return nums[i] + "-u66"; }
function f67(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f68(i: number): string { return `k68:${words[i]}`; }
function f69(i: number): string { return `${words[i]}/69/${nums[i]}`; }
function f70(i: number): string { return "k70-" + nums[i]; }
function f71(i: number): string { return nums[i] + "-u71"; }
function f72(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f73(i: number): string { return `k73:${words[i]}`; }
function f74(i: number): string { return `${words[i]}/74/${nums[i]}`; }
function f75(i: number): string { return "k75-" + nums[i]; }
function f76(i: number): string { return nums[i] + "-u76"; }
function f77(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f78(i: number): string { return `k78:${words[i]}`; }
function f79(i: number): string { return `${words[i]}/79/${nums[i]}`; }
function f80(i: number): string { return "k80-" + nums[i]; }
function f81(i: number): string { return nums[i] + "-u81"; }
function f82(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f83(i: number): string { return `k83:${words[i]}`; }
function f84(i: number): string { return `${words[i]}/84/${nums[i]}`; }
function f85(i: number): string { return "k85-" + nums[i]; }
function f86(i: number): string { return nums[i] + "-u86"; }
function f87(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f88(i: number): string { return `k88:${words[i]}`; }
function f89(i: number): string { return `${words[i]}/89/${nums[i]}`; }
function f90(i: number): string { return "k90-" + nums[i]; }
function f91(i: number): string { return nums[i] + "-u91"; }
function f92(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f93(i: number): string { return `k93:${words[i]}`; }
function f94(i: number): string { return `${words[i]}/94/${nums[i]}`; }
function f95(i: number): string { return "k95-" + nums[i]; }
function f96(i: number): string { return nums[i] + "-u96"; }
function f97(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f98(i: number): string { return `k98:${words[i]}`; }
function f99(i: number): string { return `${words[i]}/99/${nums[i]}`; }
function f100(i: number): string { return "k100-" + nums[i]; }
function f101(i: number): string { return nums[i] + "-u101"; }
function f102(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f103(i: number): string { return `k103:${words[i]}`; }
function f104(i: number): string { return `${words[i]}/104/${nums[i]}`; }
function f105(i: number): string { return "k105-" + nums[i]; }
function f106(i: number): string { return nums[i] + "-u106"; }
function f107(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f108(i: number): string { return `k108:${words[i]}`; }
function f109(i: number): string { return `${words[i]}/109/${nums[i]}`; }
function f110(i: number): string { return "k110-" + nums[i]; }
function f111(i: number): string { return nums[i] + "-u111"; }
function f112(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f113(i: number): string { return `k113:${words[i]}`; }
function f114(i: number): string { return `${words[i]}/114/${nums[i]}`; }
function f115(i: number): string { return "k115-" + nums[i]; }
function f116(i: number): string { return nums[i] + "-u116"; }
function f117(i: number): string { return words[i] + words[(i + 1) % 3]; }
function f118(i: number): string { return `k118:${words[i]}`; }
function f119(i: number): string { return `${words[i]}/119/${nums[i]}`; }
for (let i = 0; i < 3; i++) sum += f0(i).length + f1(i).length + f2(i).length + f3(i).length + f4(i).length + f5(i).length + f6(i).length + f7(i).length + f8(i).length + f9(i).length + f10(i).length + f11(i).length + f12(i).length + f13(i).length + f14(i).length + f15(i).length + f16(i).length + f17(i).length + f18(i).length + f19(i).length + f20(i).length + f21(i).length + f22(i).length + f23(i).length + f24(i).length + f25(i).length + f26(i).length + f27(i).length + f28(i).length + f29(i).length + f30(i).length + f31(i).length + f32(i).length + f33(i).length + f34(i).length + f35(i).length + f36(i).length + f37(i).length + f38(i).length + f39(i).length + f40(i).length + f41(i).length + f42(i).length + f43(i).length + f44(i).length + f45(i).length + f46(i).length + f47(i).length + f48(i).length + f49(i).length + f50(i).length + f51(i).length + f52(i).length + f53(i).length + f54(i).length + f55(i).length + f56(i).length + f57(i).length + f58(i).length + f59(i).length + f60(i).length + f61(i).length + f62(i).length + f63(i).length + f64(i).length + f65(i).length + f66(i).length + f67(i).length + f68(i).length + f69(i).length + f70(i).length + f71(i).length + f72(i).length + f73(i).length + f74(i).length + f75(i).length + f76(i).length + f77(i).length + f78(i).length + f79(i).length + f80(i).length + f81(i).length + f82(i).length + f83(i).length + f84(i).length + f85(i).length + f86(i).length + f87(i).length + f88(i).length + f89(i).length + f90(i).length + f91(i).length + f92(i).length + f93(i).length + f94(i).length + f95(i).length + f96(i).length + f97(i).length + f98(i).length + f99(i).length + f100(i).length + f101(i).length + f102(i).length + f103(i).length + f104(i).length + f105(i).length + f106(i).length + f107(i).length + f108(i).length + f109(i).length + f110(i).length + f111(i).length + f112(i).length + f113(i).length + f114(i).length + f115(i).length + f116(i).length + f117(i).length + f118(i).length + f119(i).length;
if (sum < 0) console.log("sum");
const file = readFileSync(process.argv[2] ?? process.execPath);
const u64 = (at: number): number => Number(file.readBigUInt64LE(at));
if (file.readUInt32BE(0) === 0x7f454c46) {
  const table = u64(40), entry = file.readUInt16LE(58), count = file.readUInt16LE(60);
  const names = u64(table + file.readUInt16LE(62) * entry + 24);
  for (let k = 1; k < count; k++) {
    const at = table + k * entry, start = names + file.readUInt32LE(at);
    const name = file.toString("latin1", start, file.indexOf(0, start)), size = u64(at + 32);
    if (size >= 256) console.log("bytes of " + name + " " + size);
  }
}
