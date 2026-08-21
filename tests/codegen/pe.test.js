import PE32Builder from "../../src/codegen/pe.js";

describe("PE32+ Builder", () => {
    test("builds a valid PE32+ structure", () => {
        const code = Buffer.alloc(100);
        // Fill code with some dummy instructions
        code[0] = 0x90; // nop
        
        // Setup dummy fixups
        const fixups = [
            { type: "call_indirect", label: "GetStdHandle_IAT", offset: 10 },
            { type: "call_indirect", label: "WriteFile_IAT", offset: 20 },
            { type: "call_indirect", label: "ExitProcess_IAT", offset: 30 }
        ];

        const builder = new PE32Builder(code, fixups);
        const pe = builder.build();

        // 1. Verify DOS Header
        expect(pe.readUInt16LE(0)).toBe(0x5A4D); // 'MZ'
        const e_lfanew = pe.readUInt32LE(0x3C);
        expect(e_lfanew).toBe(0x80);

        // 2. Verify PE Signature
        expect(pe.readUInt32LE(e_lfanew)).toBe(0x00004550); // 'PE\0\0'

        // 3. Verify COFF Header
        const coffOffset = e_lfanew + 4;
        expect(pe.readUInt16LE(coffOffset)).toBe(0x8664); // AMD64 Machine
        const numSections = pe.readUInt16LE(coffOffset + 2);
        expect(numSections).toBe(2); // .text and .rdata

        // 4. Verify Optional Header Magic
        const optionalOffset = coffOffset + 20;
        expect(pe.readUInt16LE(optionalOffset)).toBe(0x20B); // PE32+ Magic

        // 5. Verify Subsystem
        expect(pe.readUInt16LE(optionalOffset + 68)).toBe(3); // Windows CUI

        // 6. Verify Section Headers
        const sectionHeaderOffset = optionalOffset + 240; // SizeOfOptionalHeader
        
        // .text section
        const textName = pe.toString("utf8", sectionHeaderOffset, sectionHeaderOffset + 5);
        expect(textName).toBe(".text");
        
        // .rdata section
        const rdataName = pe.toString("utf8", sectionHeaderOffset + 40, sectionHeaderOffset + 46);
        expect(rdataName).toBe(".rdata");

        // 7. Verify Import Directory details
        const importDirAddress = pe.readUInt32LE(optionalOffset + 120);
        expect(importDirAddress).toBeGreaterThan(0);
    });
});
