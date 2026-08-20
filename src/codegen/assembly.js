import fs from "fs";
import path from "path";

class KuralAssembler {
    constructor() {
        this.labels = new Map();
        this.fixups = [];
    }

    /**
     * Assemble Kural-generated x86-64 assembly into raw machine code.
     *
     * Supported input:
     *   - assembly string
     *   - { text: "assembly..." }
     *   - { assembly: "assembly..." }
     *   - { text: Buffer }
     *   - Buffer
     */
    assemble(input) {
        const assembly = this.normalizeInput(input);

        this.labels.clear();
        this.fixups = [];

        const lines = this.prepareLines(assembly);

        const size = this.firstPass(lines);
        const buffer = Buffer.alloc(size);

        let offset = 0;

        for (const line of lines) {
            if (this.isLabel(line)) {
                continue;
            }

            const bytes = this.encodeLine(line, offset);

            if (!Buffer.isBuffer(bytes)) {
                throw new Error(
                    `Assembler encoder did not return Buffer for: ${line}`
                );
            }

            bytes.copy(buffer, offset);
            offset += bytes.length;
        }

        if (offset !== size) {
            throw new Error(
                `Assembler size mismatch: first pass=${size}, second pass=${offset}`
            );
        }

        this.resolveFixups(buffer);

        return {
            text: buffer
        };
    }

    /**
     * Normalize all supported input forms.
     */
    normalizeInput(input) {
        if (Buffer.isBuffer(input)) {
            return Buffer.from(input);
        }

        if (typeof input === "string") {
            return input;
        }

        if (input && typeof input === "object") {
            if (Buffer.isBuffer(input.text)) {
                return Buffer.from(input.text);
            }

            if (typeof input.text === "string") {
                return input.text;
            }

            if (typeof input.assembly === "string") {
                return input.assembly;
            }

            if (typeof input.source === "string") {
                return input.source;
            }

            if (typeof input.output === "string") {
                return input.output;
            }
        }

        throw new Error(
            "Assembly input is empty or unsupported."
        );
    }

    /**
     * Convert source assembly into actual instructions.
     *
     * Metadata/data directives are intentionally removed because
     * this assembler currently produces raw machine-code bytes.
     */
    prepareLines(assembly) {
        if (Buffer.isBuffer(assembly)) {
            throw new Error(
                "Binary machine code cannot be assembled again as text."
            );
        }

        return assembly
            .split(/\r?\n/)
            .map(line => {
                // Remove comments.
                return line.split(";")[0].trim();
            })
            .filter(line => line.length > 0)
            .filter(line => !/^default\s+rel$/i.test(line))
            .filter(line => !/^section\s+/i.test(line))
            .filter(line => !/^global\s+/i.test(line))
            .filter(line => !/^extern\s+/i.test(line))
            .filter(line => !/^bits\s+/i.test(line))
            .filter(line => !/^format\s+/i.test(line))
            .filter(line => !this.isDataDefinition(line));
    }

    /**
     * Ignore NASM data definitions.
     *
     * Example:
     * format db "%lld", 10, 0
     */
    isDataDefinition(line) {
        return /^[A-Za-z_.$][A-Za-z0-9_.$]*\s+(db|dw|dd|dq|dt|do|dy|dz)\b/i.test(
            line
        );
    }

    isLabel(line) {
        return /^[A-Za-z_.$][A-Za-z0-9_.$]*:$/.test(line);
    }

    firstPass(lines) {
        let offset = 0;

        for (const line of lines) {
            if (this.isLabel(line)) {
                const label = line.slice(0, -1).trim();

                if (this.labels.has(label)) {
                    throw new Error(
                        `Duplicate label: ${label}`
                    );
                }

                this.labels.set(label, offset);
                continue;
            }

            offset += this.getInstructionSize(line);
        }

        return offset;
    }

    getInstructionSize(line) {
        const instruction = line.toLowerCase().trim();

        // ------------------------------------------------------------
        // RET
        // ------------------------------------------------------------

        if (instruction === "ret") {
            return 1;
        }

        // ------------------------------------------------------------
        // PUSH / POP
        // ------------------------------------------------------------

        if (/^push (rax|rbx|rcx|rdx|rbp)$/.test(instruction)) {
            return 1;
        }

        if (/^push (r8|r9)$/.test(instruction)) {
            return 2;
        }

        if (/^pop (rax|rbx|rcx|rdx|rbp)$/.test(instruction)) {
            return 1;
        }

        if (/^pop (r8|r9)$/.test(instruction)) {
            return 2;
        }

        // ------------------------------------------------------------
        // MOV register, immediate
        // ------------------------------------------------------------

        if (
            /^mov (rax|rbx|rcx|rdx), -?\d+$/.test(
                instruction
            )
        ) {
            return 7;
        }

        if (
            /^mov (r8|r9), -?\d+$/.test(
                instruction
            )
        ) {
            return 7;
        }

        // ------------------------------------------------------------
        // MOV register, register
        // ------------------------------------------------------------

        if (
            /^mov (rax|rbx|rcx|rdx|rbp|rsp|r8|r9), (rax|rbx|rcx|rdx|rbp|rsp|r8|r9)$/.test(
                instruction
            )
        ) {
            return 3;
        }

        // ------------------------------------------------------------
        // MOV register, [rbp +/- displacement]
        // ------------------------------------------------------------

        if (
            /^mov (rax|rbx|rcx|rdx|r8|r9), \[rbp - \d+\]$/.test(
                instruction
            )
        ) {
            return 4;
        }

        if (
            /^mov (rax|rbx|rcx|rdx|r8|r9), \[rbp \+ \d+\]$/.test(
                instruction
            )
        ) {
            return 4;
        }

        // ------------------------------------------------------------
        // MOV [rbp +/- displacement], register
        // ------------------------------------------------------------

        if (
            /^mov \[rbp - \d+\], (rax|rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 4;
        }

        if (
            /^mov \[rbp \+ \d+\], (rax|rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 4;
        }

        // ------------------------------------------------------------
        // MOV [rsp + displacement], register
        // ------------------------------------------------------------

        if (
            /^mov \[rsp \+ \d+\], (rax|rbx|rcx|rdx)$/.test(
                instruction
            )
        ) {
            return 5;
        }

        if (
            /^mov (rax|rbx|rcx|rdx), \[rsp \+ \d+\]$/.test(
                instruction
            )
        ) {
            return 5;
        }

        // ------------------------------------------------------------
        // LEA
        // ------------------------------------------------------------

        if (
            /^lea rcx, \[[A-Za-z_.$][A-Za-z0-9_.$]*\]$/.test(
                instruction
            )
        ) {
            return 7;
        }

        // ------------------------------------------------------------
        // ADD
        // ------------------------------------------------------------

        if (
            /^add (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 3;
        }

        // ------------------------------------------------------------
        // SUB
        // ------------------------------------------------------------

        if (
            /^sub (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 3;
        }

        // ------------------------------------------------------------
        // IMUL
        // ------------------------------------------------------------

        if (
            /^imul (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 4;
        }

        if (
            /^imul (rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 3;
        }

        // ------------------------------------------------------------
        // DIVISION
        // ------------------------------------------------------------

        if (instruction === "cqo") {
            return 2;
        }

        if (
            /^idiv (rbx|rcx|rdx|r8|r9)$/.test(
                instruction
            )
        ) {
            return 3;
        }

        // ------------------------------------------------------------
        // STACK
        // ------------------------------------------------------------

        if (/^sub rsp, \d+$/.test(instruction)) {
            const value = Number(
                instruction.match(/\d+$/)[0]
            );

            return value <= 127 ? 4 : 7;
        }

        if (/^add rsp, \d+$/.test(instruction)) {
            const value = Number(
                instruction.match(/\d+$/)[0]
            );

            return value <= 127 ? 4 : 7;
        }

        // ------------------------------------------------------------
        // XOR
        // ------------------------------------------------------------

        if (instruction === "xor eax, eax") {
            return 2;
        }

        // ------------------------------------------------------------
        // CALL
        // ------------------------------------------------------------

        if (
            /^call [A-Za-z_.$][A-Za-z0-9_.$]*$/.test(
                instruction
            )
        ) {
            return 5;
        }

        throw new Error(
            `Unsupported x86-64 instruction: ${line}`
        );
    }

    encodeLine(line, offset) {
        const instruction = line.toLowerCase().trim();

        // ------------------------------------------------------------
        // RET
        // ------------------------------------------------------------

        if (instruction === "ret") {
            return Buffer.from([0xC3]);
        }

        // ------------------------------------------------------------
        // PUSH / POP
        // ------------------------------------------------------------

        const pushPop = {
            "push rax": [0x50],
            "push rcx": [0x51],
            "push rdx": [0x52],
            "push rbx": [0x53],
            "push rbp": [0x55],

            "pop rax": [0x58],
            "pop rcx": [0x59],
            "pop rdx": [0x5A],
            "pop rbx": [0x5B],
            "pop rbp": [0x5D],

            "push r8": [0x41, 0x50],
            "push r9": [0x41, 0x51],

            "pop r8": [0x41, 0x58],
            "pop r9": [0x41, 0x59]
        };

        if (pushPop[instruction]) {
            return Buffer.from(pushPop[instruction]);
        }

        let match;

        // ------------------------------------------------------------
        // MOV register, immediate
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov (rax|rbx|rcx|rdx), (-?\d+)$/
        );

        if (match) {
            const register = this.getRegisterCode(match[1]);
            const value = Number(match[2]);

            const buffer = Buffer.alloc(7);

            buffer[0] = 0x48;
            buffer[1] = 0xC7;
            buffer[2] = 0xC0 | register;

            buffer.writeInt32LE(value, 3);

            return buffer;
        }

        match = instruction.match(
            /^mov (r8|r9), (-?\d+)$/
        );

        if (match) {
            const register = this.getRegisterCode(match[1]);
            const value = Number(match[2]);

            const buffer = Buffer.alloc(7);

            buffer[0] = 0x49;
            buffer[1] = 0xC7;
            buffer[2] = 0xC0 | (register - 8);

            buffer.writeInt32LE(value, 3);

            return buffer;
        }

        // ------------------------------------------------------------
        // MOV register, register
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov (rax|rbx|rcx|rdx|rbp|rsp|r8|r9), (rax|rbx|rcx|rdx|rbp|rsp|r8|r9)$/
        );

        if (match) {
            return this.encodeMovRegister(
                match[1],
                match[2]
            );
        }

        // ------------------------------------------------------------
        // MOV register, [rbp - displacement]
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov (rax|rbx|rcx|rdx|r8|r9), \[rbp - (\d+)\]$/
        );

        if (match) {
            return this.encodeLoadRbp(
                match[1],
                Number(match[2])
            );
        }

        // ------------------------------------------------------------
        // MOV [rbp - displacement], register
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov \[rbp - (\d+)\], (rax|rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeStoreRbp(
                Number(match[1]),
                match[2]
            );
        }

        // ------------------------------------------------------------
        // MOV register, [rbp + displacement]
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov (rax|rbx|rcx|rdx|r8|r9), \[rbp \+ (\d+)\]$/
        );

        if (match) {
            return this.encodeLoadRbpPositive(
                match[1],
                Number(match[2])
            );
        }

        // ------------------------------------------------------------
        // MOV [rbp + displacement], register
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov \[rbp \+ (\d+)\], (rax|rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeStoreRbpPositive(
                Number(match[1]),
                match[2]
            );
        }

        // ------------------------------------------------------------
        // MOV [rsp + displacement], register
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov \[rsp \+ (\d+)\], (rax|rbx|rcx|rdx)$/
        );

        if (match) {
            return this.encodeRspStore(
                Number(match[1]),
                match[2]
            );
        }

        // ------------------------------------------------------------
        // MOV register, [rsp + displacement]
        // ------------------------------------------------------------

        match = instruction.match(
            /^mov (rax|rbx|rcx|rdx), \[rsp \+ (\d+)\]$/
        );

        if (match) {
            return this.encodeRspLoad(
                match[1],
                Number(match[2])
            );
        }

        // ------------------------------------------------------------
        // LEA rcx, [label]
        // ------------------------------------------------------------

        match = instruction.match(
            /^lea rcx, \[([A-Za-z_.$][A-Za-z0-9_.$]*)\]$/
        );

        if (match) {
            const label = match[1];

            const buffer = Buffer.alloc(7);

            buffer[0] = 0x48;
            buffer[1] = 0x8D;
            buffer[2] = 0x0D;

            this.fixups.push({
                type: "lea",
                label,
                offset: offset + 3
            });

            return buffer;
        }

        // ------------------------------------------------------------
        // ADD
        // ------------------------------------------------------------

        match = instruction.match(
            /^add (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeTwoRegisterInstruction(
                0x01,
                match[1],
                match[2]
            );
        }

        // ------------------------------------------------------------
        // SUB
        // ------------------------------------------------------------

        match = instruction.match(
            /^sub (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeTwoRegisterInstruction(
                0x29,
                match[1],
                match[2]
            );
        }

        // ------------------------------------------------------------
        // IMUL destination, source
        // ------------------------------------------------------------

        match = instruction.match(
            /^imul (rax|rbx|rcx|rdx|r8|r9), (rax|rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeImulTwoRegister(
                match[1],
                match[2]
            );
        }

        // ------------------------------------------------------------
        // IMUL one register
        // ------------------------------------------------------------

        match = instruction.match(
            /^imul (rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeUnaryGroupInstruction(
                0x5,
                match[1]
            );
        }

        // ------------------------------------------------------------
        // CQO
        // ------------------------------------------------------------

        if (instruction === "cqo") {
            return Buffer.from([
                0x48,
                0x99
            ]);
        }

        // ------------------------------------------------------------
        // IDIV
        // ------------------------------------------------------------

        match = instruction.match(
            /^idiv (rbx|rcx|rdx|r8|r9)$/
        );

        if (match) {
            return this.encodeUnaryGroupInstruction(
                0x7,
                match[1]
            );
        }

        // ------------------------------------------------------------
        // SUB RSP, immediate
        // ------------------------------------------------------------

        match = instruction.match(
            /^sub rsp, (\d+)$/
        );

        if (match) {
            return this.encodeStackImmediate(
                0xEC,
                Number(match[1])
            );
        }

        // ------------------------------------------------------------
        // ADD RSP, immediate
        // ------------------------------------------------------------

        match = instruction.match(
            /^add rsp, (\d+)$/
        );

        if (match) {
            return this.encodeStackImmediate(
                0xC4,
                Number(match[1])
            );
        }

        // ------------------------------------------------------------
        // XOR EAX, EAX
        // ------------------------------------------------------------

        if (instruction === "xor eax, eax") {
            return Buffer.from([
                0x31,
                0xC0
            ]);
        }

        // ------------------------------------------------------------
        // CALL label
        // ------------------------------------------------------------

        match = instruction.match(
            /^call ([A-Za-z_.$][A-Za-z0-9_.$]*)$/
        );

        if (match) {
            const label = match[1];

            const buffer = Buffer.alloc(5);

            buffer[0] = 0xE8;

            this.fixups.push({
                type: "call",
                label,
                offset: offset + 1
            });

            return buffer;
        }

        throw new Error(
            `Unsupported x86-64 instruction: ${line}`
        );
    }

    // ================================================================
    // REGISTER HELPERS
    // ================================================================

    getRegisterCode(register) {
        const registers = {
            rax: 0,
            rcx: 1,
            rdx: 2,
            rbx: 3,
            rsp: 4,
            rbp: 5,
            rsi: 6,
            rdi: 7,

            r8: 8,
            r9: 9
        };

        const value = registers[register];

        if (value === undefined) {
            throw new Error(
                `Unsupported register: ${register}`
            );
        }

        return value;
    }

    getRexPrefix(w, reg, rm) {
        let rex = 0x40;

        if (w) {
            rex |= 0x08;
        }

        if (reg >= 8) {
            rex |= 0x04;
        }

        if (rm >= 8) {
            rex |= 0x01;
        }

        return rex;
    }

    // ================================================================
    // MOV REGISTER, REGISTER
    // ================================================================

    encodeMovRegister(destination, source) {
        const dst = this.getRegisterCode(destination);
        const src = this.getRegisterCode(source);

        const rex = this.getRexPrefix(
            true,
            src,
            dst
        );

        const modrm =
            0xC0 |
            ((src & 7) << 3) |
            (dst & 7);

        return Buffer.from([
            rex,
            0x89,
            modrm
        ]);
    }

    // ================================================================
    // MOV REGISTER, [RBP - disp8]
    // ================================================================

    encodeLoadRbp(register, displacement) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RBP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            5
        );

        const modrm =
            0x45 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x8B,
            modrm,
            (-displacement) & 0xFF
        ]);
    }

    // ================================================================
    // MOV [RBP - disp8], REGISTER
    // ================================================================

    encodeStoreRbp(displacement, register) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RBP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            5
        );

        const modrm =
            0x45 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x89,
            modrm,
            (-displacement) & 0xFF
        ]);
    }

    // ================================================================
    // MOV REGISTER, [RBP + disp8]
    // ================================================================

    encodeLoadRbpPositive(register, displacement) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RBP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            5
        );

        const modrm =
            0x45 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x8B,
            modrm,
            displacement & 0xFF
        ]);
    }

    // ================================================================
    // MOV [RBP + disp8], REGISTER
    // ================================================================

    encodeStoreRbpPositive(displacement, register) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RBP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            5
        );

        const modrm =
            0x45 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x89,
            modrm,
            displacement & 0xFF
        ]);
    }

    // ================================================================
    // MOV [RSP + disp8], REGISTER
    // ================================================================

    encodeRspStore(displacement, register) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RSP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            4
        );

        const modrm =
            0x44 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x89,
            modrm,
            0x24,
            displacement & 0xFF
        ]);
    }

    // ================================================================
    // MOV REGISTER, [RSP + disp8]
    // ================================================================

    encodeRspLoad(register, displacement) {
        const reg = this.getRegisterCode(register);

        if (displacement > 127) {
            throw new Error(
                `RSP displacement too large: ${displacement}`
            );
        }

        const rex = this.getRexPrefix(
            true,
            reg,
            4
        );

        const modrm =
            0x44 |
            ((reg & 7) << 3);

        return Buffer.from([
            rex,
            0x8B,
            modrm,
            0x24,
            displacement & 0xFF
        ]);
    }

    // ================================================================
    // ADD / SUB
    // ================================================================

    encodeTwoRegisterInstruction(
        opcode,
        destination,
        source
    ) {
        const dst = this.getRegisterCode(destination);
        const src = this.getRegisterCode(source);

        const rex = this.getRexPrefix(
            true,
            src,
            dst
        );

        const modrm =
            0xC0 |
            ((src & 7) << 3) |
            (dst & 7);

        return Buffer.from([
            rex,
            opcode,
            modrm
        ]);
    }

    // ================================================================
    // IMUL r64, r/m64
    // ================================================================

    encodeImulTwoRegister(
        destination,
        source
    ) {
        const dst = this.getRegisterCode(destination);
        const src = this.getRegisterCode(source);

        const rex = this.getRexPrefix(
            true,
            dst,
            src
        );

        const modrm =
            0xC0 |
            ((dst & 7) << 3) |
            (src & 7);

        return Buffer.from([
            rex,
            0x0F,
            0xAF,
            modrm
        ]);
    }

    // ================================================================
    // GROUP 3 UNARY:
    //
    // F7 /5 = IMUL
    // F7 /7 = IDIV
    // ================================================================

    encodeUnaryGroupInstruction(
        group,
        register
    ) {
        const reg = this.getRegisterCode(register);

        const rex = this.getRexPrefix(
            true,
            group,
            reg
        );

        const modrm =
            0xC0 |
            ((group & 7) << 3) |
            (reg & 7);

        return Buffer.from([
            rex,
            0xF7,
            modrm
        ]);
    }

    // ================================================================
    // STACK IMMEDIATE
    // ================================================================

    encodeStackImmediate(opcode, value) {
        if (value <= 127) {
            return Buffer.from([
                0x48,
                0x83,
                opcode,
                value
            ]);
        }

        const buffer = Buffer.alloc(7);

        buffer[0] = 0x48;
        buffer[1] = 0x81;
        buffer[2] = opcode;

        buffer.writeInt32LE(
            value,
            3
        );

        return buffer;
    }

    // ================================================================
    // FIXUPS
    // ================================================================

    resolveFixups(buffer) {
        for (const fixup of this.fixups) {
            const label = fixup.label;

            /*
             * External symbols are not resolvable by this raw assembler.
             *
             * printf:
             *   resolved later by linker/runtime.
             *
             * format:
             *   data section is not part of this raw text buffer.
             */
            if (
                label === "printf" ||
                label === "format"
            ) {
                continue;
            }

            if (!this.labels.has(label)) {
                throw new Error(
                    `Undefined label: ${label}`
                );
            }

            const target =
                this.labels.get(label);

            const relative =
                target -
                (fixup.offset + 4);

            if (
                relative < -2147483648 ||
                relative > 2147483647
            ) {
                throw new Error(
                    `Relative displacement out of range for ${label}`
                );
            }

            buffer.writeInt32LE(
                relative,
                fixup.offset
            );
        }
    }

    // ================================================================
    // WRITE
    // ================================================================

    write(input, outputFile) {
        let result;

        /*
         * If the caller passes already assembled bytes,
         * write them directly.
         */
        if (Buffer.isBuffer(input)) {
            result = {
                text: Buffer.from(input)
            };
        }

        /*
         * If the caller passes:
         *
         * { text: Buffer }
         */
        else if (
            input &&
            typeof input === "object" &&
            Buffer.isBuffer(input.text)
        ) {
            result = {
                text: Buffer.from(input.text)
            };
        }

        /*
         * Otherwise assemble source.
         */
        else {
            result = this.assemble(input);
        }

        if (!outputFile) {
            throw new Error(
                "Output file path is required."
            );
        }

        const directory =
            path.dirname(outputFile);

        fs.mkdirSync(directory, {
            recursive: true
        });

        fs.writeFileSync(
            outputFile,
            result.text
        );

        return outputFile;
    }
}

export default KuralAssembler;