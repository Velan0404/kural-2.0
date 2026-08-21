import fs from "fs";

class PEBuilder {
    constructor(options = {}) {
        this.imageBase = options.imageBase ?? 0x140000000;
        this.sectionAlignment = options.sectionAlignment ?? 0x1000;
        this.fileAlignment = options.fileAlignment ?? 0x200;
    }

    align(value, alignment) {
        return Math.ceil(value / alignment) * alignment;
    }

    writeUInt64LE(buffer, value, offset) {
        const low = value >>> 0;
        const high = Math.floor(value / 0x100000000) >>> 0;
        buffer.writeUInt32LE(low, offset);
        buffer.writeUInt32LE(high, offset + 4);
    }

    build(codeBuffer, fixups = []) {
        // 1. Copy the code buffer so we can modify displacements in it
        const code = Buffer.from(codeBuffer);

        // 2. Setup section sizes and alignments
        const headersSize = 0x200; // Aligned to fileAlignment (0x200)
        
        const textVirtualSize = code.length;
        const textRawSize = this.align(textVirtualSize, this.fileAlignment);
        const textRva = 0x1000;
        const textRawOffset = headersSize;

        const rdataRva = this.align(textRva + textVirtualSize, this.sectionAlignment);
        const rdataRawOffset = textRawOffset + textRawSize;

        // 3. Resolve fixups in the code buffer pointing to DLL IAT entries
        const IAT_offsets = {
            "GetStdHandle_IAT": rdataRva + 0x28,
            "WriteFile_IAT": rdataRva + 0x30,
            "ExitProcess_IAT": rdataRva + 0x38
        };

        for (const fixup of fixups) {
            const targetRva = IAT_offsets[fixup.label];
            if (targetRva !== undefined) {
                // The relative displacement calculation:
                // nextInstructionRva = textRva + fixup.offset + 4 (since displacement starts at offset, and next instruction is at offset + 4)
                const nextInstructionRva = textRva + fixup.offset + 4;
                const displacement = targetRva - nextInstructionRva;
                code.writeInt32LE(displacement, fixup.offset);
            }
        }

        // 4. Construct .rdata section content (Imports structures)
        const rdataContent = Buffer.alloc(160);

        // IMAGE_IMPORT_DESCRIPTOR for kernel32.dll
        rdataContent.writeUInt32LE(rdataRva + 0x48, 0x00); // ImportLookupTableRVA (ILT)
        rdataContent.writeUInt32LE(0, 0x04);               // TimeDateStamp
        rdataContent.writeUInt32LE(0, 0x08);               // ForwarderChain
        rdataContent.writeUInt32LE(rdataRva + 0x92, 0x0C); // NameRVA (kernel32.dll)
        rdataContent.writeUInt32LE(rdataRva + 0x28, 0x10); // ImportAddressTableRVA (IAT)
        // Null terminator descriptor at 0x14-0x27 is all 0s

        // Import Address Table (IAT)
        rdataContent.writeUInt32LE(rdataRva + 0x68, 0x28); // points to GetStdHandle hint/name
        rdataContent.writeUInt32LE(rdataRva + 0x78, 0x30); // points to WriteFile hint/name
        rdataContent.writeUInt32LE(rdataRva + 0x84, 0x38); // points to ExitProcess hint/name
        // IAT Null terminator at 0x40

        // Import Lookup Table (ILT)
        rdataContent.writeUInt32LE(rdataRva + 0x68, 0x48); // points to GetStdHandle hint/name
        rdataContent.writeUInt32LE(rdataRva + 0x78, 0x50); // points to WriteFile hint/name
        rdataContent.writeUInt32LE(rdataRva + 0x84, 0x58); // points to ExitProcess hint/name
        // ILT Null terminator at 0x60

        // Hint/Name Table (IMAGE_IMPORT_BY_NAME)
        rdataContent.writeUInt16LE(0, 0x68);
        rdataContent.write("GetStdHandle\0", 0x6A, "ascii");

        rdataContent.writeUInt16LE(0, 0x78);
        rdataContent.write("WriteFile\0", 0x7A, "ascii");

        rdataContent.writeUInt16LE(0, 0x84);
        rdataContent.write("ExitProcess\0", 0x86, "ascii");

        // DLL Name
        rdataContent.write("kernel32.dll\0", 0x92, "ascii");

        const rdataVirtualSize = rdataContent.length;
        const rdataRawSize = this.align(rdataVirtualSize, this.fileAlignment);

        const imageSize = this.align(rdataRva + rdataVirtualSize, this.sectionAlignment);

        // 5. Build final PE executable buffer
        const totalSize = headersSize + textRawSize + rdataRawSize;
        const buffer = Buffer.alloc(totalSize);

        // DOS Header
        buffer.writeUInt16LE(0x5A4D, 0); // e_magic
        buffer.writeUInt32LE(0x80, 0x3C); // e_lfanew

        // PE Signature
        buffer.writeUInt32LE(0x00004550, 0x80);

        // COFF File Header
        const coff = 0x84;
        buffer.writeUInt16LE(0x8664, coff);       // Machine: AMD64
        buffer.writeUInt16LE(2, coff + 2);        // NumberOfSections: 2 (.text and .rdata)
        buffer.writeUInt32LE(0, coff + 4);        // TimeDateStamp
        buffer.writeUInt32LE(0, coff + 8);        // PointerToSymbolTable
        buffer.writeUInt32LE(0, coff + 12);       // NumberOfSymbols
        buffer.writeUInt16LE(240, coff + 16);     // SizeOfOptionalHeader
        buffer.writeUInt16LE(0x0022, coff + 18);  // Characteristics: EXECUTABLE_IMAGE | LARGE_ADDRESS_AWARE

        // PE32+ Optional Header
        const optional = coff + 20;
        buffer.writeUInt16LE(0x20B, optional);                      // Magic: PE32+
        buffer.writeUInt8(1, optional + 2);                         // MajorLinkerVersion
        buffer.writeUInt8(0, optional + 3);                         // MinorLinkerVersion
        buffer.writeUInt32LE(textRawSize, optional + 4);            // SizeOfCode
        buffer.writeUInt32LE(rdataRawSize, optional + 8);           // SizeOfInitializedData
        buffer.writeUInt32LE(0, optional + 12);                     // SizeOfUninitializedData
        buffer.writeUInt32LE(textRva, optional + 16);               // AddressOfEntryPoint
        buffer.writeUInt32LE(textRva, optional + 20);               // BaseOfCode
        this.writeUInt64LE(buffer, this.imageBase, optional + 24);   // ImageBase
        buffer.writeUInt32LE(this.sectionAlignment, optional + 32);  // SectionAlignment
        buffer.writeUInt32LE(this.fileAlignment, optional + 36);     // FileAlignment
        buffer.writeUInt16LE(6, optional + 40);                     // MajorOperatingSystemVersion
        buffer.writeUInt16LE(0, optional + 42);                     // MinorOperatingSystemVersion
        buffer.writeUInt16LE(0, optional + 44);                     // MajorImageVersion
        buffer.writeUInt16LE(0, optional + 46);                     // MinorImageVersion
        buffer.writeUInt16LE(6, optional + 48);                     // MajorSubsystemVersion
        buffer.writeUInt16LE(0, optional + 50);                     // MinorSubsystemVersion
        buffer.writeUInt32LE(0, optional + 52);                     // Win32VersionValue
        buffer.writeUInt32LE(imageSize, optional + 56);             // SizeOfImage
        buffer.writeUInt32LE(headersSize, optional + 60);           // SizeOfHeaders
        buffer.writeUInt32LE(0, optional + 64);                     // CheckSum
        buffer.writeUInt16LE(3, optional + 68);                     // Subsystem: Windows CUI
        buffer.writeUInt16LE(0x8140, optional + 70);                // DllCharacteristics
        this.writeUInt64LE(buffer, 0x100000, optional + 72);        // SizeOfStackReserve
        this.writeUInt64LE(buffer, 0x1000, optional + 80);          // SizeOfStackCommit
        this.writeUInt64LE(buffer, 0x100000, optional + 88);        // SizeOfHeapReserve
        this.writeUInt64LE(buffer, 0x1000, optional + 96);          // SizeOfHeapCommit
        buffer.writeUInt32LE(0, optional + 104);                    // LoaderFlags
        buffer.writeUInt32LE(16, optional + 108);                   // NumberOfRvaAndSizes

        // Data Directories
        // Directory 1: Import Table
        buffer.writeUInt32LE(rdataRva, optional + 120);             // VirtualAddress
        buffer.writeUInt32LE(40, optional + 124);                   // Size (one descriptor + null descriptor = 40)

        // Directory 12: IAT
        buffer.writeUInt32LE(rdataRva + 0x28, optional + 208);      // VirtualAddress (IAT start)
        buffer.writeUInt32LE(32, optional + 212);                   // Size (3 entries + null entry = 32)

        // Section Table
        const sectionTableOffset = optional + 240;

        // .text section header
        const textSection = sectionTableOffset;
        buffer.write(".text", textSection, "ascii");
        buffer.writeUInt32LE(textVirtualSize, textSection + 8);
        buffer.writeUInt32LE(textRva, textSection + 12);
        buffer.writeUInt32LE(textRawSize, textSection + 16);
        buffer.writeUInt32LE(textRawOffset, textSection + 20);
        buffer.writeUInt32LE(0, textSection + 24);
        buffer.writeUInt32LE(0, textSection + 28);
        buffer.writeUInt16LE(0, textSection + 32);
        buffer.writeUInt16LE(0, textSection + 34);
        buffer.writeUInt32LE(0x60000020, textSection + 36); // Characteristics: CODE | EXECUTE | READ

        // .rdata section header
        const rdataSection = textSection + 40;
        buffer.write(".rdata", rdataSection, "ascii");
        buffer.writeUInt32LE(rdataVirtualSize, rdataSection + 8);
        buffer.writeUInt32LE(rdataRva, rdataSection + 12);
        buffer.writeUInt32LE(rdataRawSize, rdataSection + 16);
        buffer.writeUInt32LE(rdataRawOffset, rdataSection + 20);
        buffer.writeUInt32LE(0, rdataSection + 24);
        buffer.writeUInt32LE(0, rdataSection + 28);
        buffer.writeUInt16LE(0, rdataSection + 32);
        buffer.writeUInt16LE(0, rdataSection + 34);
        buffer.writeUInt32LE(0xC0000040, rdataSection + 36); // Characteristics: INITIALIZED_DATA | READ | WRITE

        // Copy raw code section contents
        code.copy(buffer, textRawOffset);

        // Copy raw rdata section contents
        rdataContent.copy(buffer, rdataRawOffset);

        return buffer;
    }
}

export default PEBuilder;
