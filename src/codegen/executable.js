import fs from "fs";
import path from "path";

class KuralExecutableBuilder {

    constructor(options = {}) {
        this.imageBase =
            options.imageBase ?? 0x140000000;

        this.sectionAlignment =
            options.sectionAlignment ?? 0x1000;

        this.fileAlignment =
            options.fileAlignment ?? 0x200;
    }

    build(machineCode, outputFile) {

        /*
         * --------------------------------------------------
         * VALIDATE MACHINE CODE
         * --------------------------------------------------
         */

        if (!Buffer.isBuffer(machineCode)) {
            throw new Error(
                "Kural executable builder requires native machine code as a Buffer."
            );
        }

        if (machineCode.length === 0) {
            throw new Error(
                "Native machine code is empty."
            );
        }

        if (!outputFile) {
            throw new Error(
                "Output executable path is required."
            );
        }

        /*
         * --------------------------------------------------
         * OUTPUT DIRECTORY
         * --------------------------------------------------
         */

        const outputDirectory =
            path.dirname(outputFile);

        fs.mkdirSync(
            outputDirectory,
            {
                recursive: true
            }
        );

        /*
         * --------------------------------------------------
         * BUILD PE32+ EXECUTABLE
         * --------------------------------------------------
         */

        const executable =
            this.createPE64(machineCode);

        /*
         * --------------------------------------------------
         * WRITE EXE
         * --------------------------------------------------
         */

        fs.writeFileSync(
            outputFile,
            executable
        );

        /*
         * --------------------------------------------------
         * VERIFY
         * --------------------------------------------------
         */

        if (!fs.existsSync(outputFile)) {
            throw new Error(
                "Kural PE writer failed to create executable."
            );
        }

        const stats =
            fs.statSync(outputFile);

        if (stats.size === 0) {
            throw new Error(
                "Kural PE writer created an empty executable."
            );
        }

        return {
            executableFile: outputFile,
            size: stats.size
        };
    }

    /*
     * ======================================================
     * PE32+ WRITER
     * ======================================================
     *
     * Creates a minimal Windows x86-64 executable.
     *
     * Current architecture:
     *
     *     DOS Header
     *          ↓
     *     PE Signature
     *          ↓
     *     COFF Header
     *          ↓
     *     PE32+ Optional Header
     *          ↓
     *     Section Header
     *          ↓
     *     .text section
     *
     * No external linker.
     * No NASM.
     * No GCC.
     *
     * ======================================================
     */

    createPE64(code) {

        const dosHeaderSize = 0x40;

        const peOffset =
            0x80;

        const coffHeaderSize =
            20;

        const optionalHeaderSize =
            240;

        const sectionHeaderSize =
            40;

        const numberOfSections =
            1;

        const headersSize =
            this.align(
                peOffset +
                4 +
                coffHeaderSize +
                optionalHeaderSize +
                sectionHeaderSize,
                this.fileAlignment
            );

        const textRawSize =
            this.align(
                code.length,
                this.fileAlignment
            );

        const textVirtualSize =
            code.length;

        const textRva =
            this.sectionAlignment;

        const imageSize =
            this.align(
                textRva + textVirtualSize,
                this.sectionAlignment
            );

        const entryPoint =
            textRva;

        const totalSize =
            headersSize + textRawSize;

        const buffer =
            Buffer.alloc(totalSize);

        /*
         * --------------------------------------------------
         * DOS HEADER
         * --------------------------------------------------
         */

        buffer.writeUInt16LE(
            0x5A4D,
            0
        );

        /*
         * e_lfanew
         */

        buffer.writeUInt32LE(
            peOffset,
            0x3C
        );

        /*
         * --------------------------------------------------
         * PE SIGNATURE
         * --------------------------------------------------
         */

        buffer.writeUInt32LE(
            0x00004550,
            peOffset
        );

        /*
         * --------------------------------------------------
         * COFF HEADER
         * --------------------------------------------------
         */

        const coff =
            peOffset + 4;

        /*
         * Machine = AMD64
         */

        buffer.writeUInt16LE(
            0x8664,
            coff
        );

        /*
         * Number of sections
         */

        buffer.writeUInt16LE(
            numberOfSections,
            coff + 2
        );

        /*
         * Size of optional header
         */

        buffer.writeUInt16LE(
            optionalHeaderSize,
            coff + 16
        );

        /*
         * Characteristics
         *
         * EXECUTABLE_IMAGE
         * LARGE_ADDRESS_AWARE
         */

        buffer.writeUInt16LE(
            0x0022,
            coff + 18
        );

        /*
         * --------------------------------------------------
         * OPTIONAL HEADER
         * --------------------------------------------------
         */

        const optional =
            coff + coffHeaderSize;

        /*
         * PE32+
         */

        buffer.writeUInt16LE(
            0x20B,
            optional
        );

        /*
         * Entry point RVA
         */

        buffer.writeUInt32LE(
            entryPoint,
            optional + 16
        );

        /*
         * Image base
         *
         * 64-bit
         */

        this.writeUInt64LE(
            buffer,
            this.imageBase,
            optional + 24
        );

        /*
         * Section alignment
         */

        buffer.writeUInt32LE(
            this.sectionAlignment,
            optional + 32
        );

        /*
         * File alignment
         */

        buffer.writeUInt32LE(
            this.fileAlignment,
            optional + 36
        );

        /*
         * Image size
         */

        buffer.writeUInt32LE(
            imageSize,
            optional + 56
        );

        /*
         * Headers size
         */

        buffer.writeUInt32LE(
            headersSize,
            optional + 60
        );

        /*
         * Subsystem = Windows CUI
         */

        buffer.writeUInt16LE(
            3,
            optional + 68
        );

        /*
         * DLL characteristics
         *
         * NX_COMPAT
         * DYNAMIC_BASE
         */

        buffer.writeUInt16LE(
            0x0140,
            optional + 70
        );

        /*
         * Stack reserve
         */

        this.writeUInt64LE(
            buffer,
            0x100000,
            optional + 72
        );

        /*
         * Stack commit
         */

        this.writeUInt64LE(
            buffer,
            0x1000,
            optional + 80
        );

        /*
         * Heap reserve
         */

        this.writeUInt64LE(
            buffer,
            0x100000,
            optional + 88
        );

        /*
         * Heap commit
         */

        this.writeUInt64LE(
            buffer,
            0x1000,
            optional + 96
        );

        /*
         * Number of data directories
         */

        buffer.writeUInt32LE(
            16,
            optional + 108
        );

        /*
         * No import table yet.
         *
         * Runtime imports will be added
         * when Kural runtime support is implemented.
         */

        /*
         * --------------------------------------------------
         * SECTION HEADER
         * --------------------------------------------------
         */

        const section =
            optional +
            optionalHeaderSize;

        /*
         * ".text"
         */

        buffer.write(
            ".text",
            section,
            "ascii"
        );

        /*
         * Virtual size
         */

        buffer.writeUInt32LE(
            textVirtualSize,
            section + 8
        );

        /*
         * RVA
         */

        buffer.writeUInt32LE(
            textRva,
            section + 12
        );

        /*
         * Raw size
         */

        buffer.writeUInt32LE(
            textRawSize,
            section + 16
        );

        /*
         * Raw file offset
         */

        buffer.writeUInt32LE(
            headersSize,
            section + 20
        );

        /*
         * Characteristics:
         *
         * CODE
         * EXECUTE
         * READ
         */

        buffer.writeUInt32LE(
            0x60000020,
            section + 36
        );

        /*
         * --------------------------------------------------
         * WRITE MACHINE CODE
         * --------------------------------------------------
         */

        code.copy(
            buffer,
            headersSize
        );

        return buffer;
    }

    /*
     * --------------------------------------------------
     * ALIGN
     * --------------------------------------------------
     */

    align(value, alignment) {

        return Math.ceil(
            value / alignment
        ) * alignment;
    }

    /*
     * --------------------------------------------------
     * WRITE UINT64
     * --------------------------------------------------
     */

    writeUInt64LE(
        buffer,
        value,
        offset
    ) {

        const low =
            value >>> 0;

        const high =
            Math.floor(
                value / 0x100000000
            ) >>> 0;

        buffer.writeUInt32LE(
            low,
            offset
        );

        buffer.writeUInt32LE(
            high,
            offset + 4
        );
    }
}

export default KuralExecutableBuilder;