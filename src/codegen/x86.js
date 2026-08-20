class X86Generator {
    constructor() {
        this.output = [];
        this.functions = [];
        this.main = [];
        this.current = null;

        this.variables = {};
        this.stackOffset = 0;
        this.parameterCount = 0;

        this.valueStack = [];
        this.callArguments = [];
    }

    generate(ir) {
        this.output = [];
        this.functions = [];
        this.main = [];
        this.current = null;

        this.variables = {};
        this.stackOffset = 0;
        this.parameterCount = 0;

        this.valueStack = [];
        this.callArguments = [];

        for (const instruction of ir) {
            this.generateInstruction(instruction);
        }

        this.emitProgram();

        return this.output.join("\n");
    }

    // ================================================================
    // PROGRAM
    // ================================================================

    emitProgram() {
        this.output.push("default rel");
        this.output.push("");

        this.output.push("extern printf");
        this.output.push("");

        this.output.push("global main");
        this.output.push("");

        this.output.push("section .data");
        this.output.push("");

        this.output.push('format db "%lld", 10, 0');
        this.output.push("");

        this.output.push("section .text");
        this.output.push("");

        // ------------------------------------------------------------
        // MAIN
        // ------------------------------------------------------------

        this.output.push("main:");
        this.output.push("    push rbp");
        this.output.push("    mov rbp, rsp");

        /*
         * Windows x64 ABI:
         * 32 bytes shadow/home space.
         */
        this.output.push("    sub rsp, 32");

        for (const line of this.main) {
            this.output.push(line);
        }

        this.output.push("    xor eax, eax");

        this.output.push("    mov rsp, rbp");
        this.output.push("    pop rbp");
        this.output.push("    ret");
        this.output.push("");

        // ------------------------------------------------------------
        // FUNCTIONS
        // ------------------------------------------------------------

        for (const functionCode of this.functions) {
            this.output.push(...functionCode);
            this.output.push("");
        }
    }

    // ================================================================
    // EMIT
    // ================================================================

    emit(line) {
        if (!this.current) {
            throw new Error(
                "No active function."
            );
        }

        this.current.push(line);
    }

    // ================================================================
    // IR DISPATCH
    // ================================================================

    generateInstruction(instruction) {
        switch (instruction.op) {
            case "FUNCTION":
                this.generateFunction(
                    instruction.value
                );
                break;

            case "PARAM":
                this.generateParam(
                    instruction.value
                );
                break;

            case "END_FUNCTION":
                this.generateEndFunction();
                break;

            case "CONST":
                this.generateConst(
                    instruction.value
                );
                break;

            case "LOAD":
                this.generateLoad(
                    instruction.value
                );
                break;

            case "STORE":
                this.generateStore(
                    instruction.value
                );
                break;

            case "ADD":
                this.generateAdd();
                break;

            case "SUB":
                this.generateSub();
                break;

            case "MUL":
                this.generateMul();
                break;

            case "DIV":
                this.generateDiv();
                break;

            case "CALL":
                this.generateCall(
                    instruction.value
                );
                break;

            case "PRINT":
                this.generatePrint();
                break;

            default:
                throw new Error(
                    `Unknown IR instruction: ${instruction.op}`
                );
        }
    }

    // ================================================================
    // FUNCTION
    // ================================================================

    generateFunction(name) {
        this.current = [];

        this.current.push(`${name}:`);

        this.current.push("    push rbp");
        this.current.push("    mov rbp, rsp");

        /*
         * Local stack space.
         *
         * Current implementation reserves 64 bytes.
         */
        this.current.push("    sub rsp, 64");

        this.variables = {};
        this.stackOffset = 0;
        this.parameterCount = 0;

        this.valueStack = [];
    }

    // ================================================================
    // PARAMETERS
    // ================================================================

    generateParam(name) {
        /*
         * Windows x64 calling convention:
         *
         * arg1 = RCX
         * arg2 = RDX
         * arg3 = R8
         * arg4 = R9
         */
        const registers = [
            "rcx",
            "rdx",
            "r8",
            "r9"
        ];

        const register =
            registers[this.parameterCount];

        this.stackOffset += 8;

        this.variables[name] =
            this.stackOffset;

        if (register) {
            this.emit(
                `    mov [rbp - ${this.stackOffset}], ${register}`
            );
        } else {
            /*
             * Stack arguments are above the saved RBP
             * and the Windows shadow space.
             */
            const stackArgumentOffset =
                48 +
                ((this.parameterCount - 4) * 8);

            this.emit(
                `    mov rax, [rbp + ${stackArgumentOffset}]`
            );

            this.emit(
                `    mov [rbp - ${this.stackOffset}], rax`
            );
        }

        this.parameterCount++;
    }

    // ================================================================
    // END FUNCTION
    // ================================================================

    generateEndFunction() {
        this.emit("    mov rsp, rbp");
        this.emit("    pop rbp");
        this.emit("    ret");

        this.functions.push(
            this.current
        );

        this.current = null;

        this.variables = {};
        this.stackOffset = 0;
        this.parameterCount = 0;
        this.valueStack = [];
    }

    // ================================================================
    // CONSTANT
    // ================================================================

    generateConst(value) {
        /*
         * At program/main level, constants are function arguments.
         */
        if (this.current === null) {
            const register =
                this.getArgumentRegister(
                    this.callArguments.length
                );

            if (register) {
                this.main.push(
                    `    mov ${register}, ${value}`
                );

                this.callArguments.push(true);

                return;
            }
        }

        this.pushValue();

        this.emit(
            `    mov rax, ${value}`
        );
    }

    // ================================================================
    // LOAD VARIABLE
    // ================================================================

    generateLoad(name) {
        const offset =
            this.variables[name];

        if (offset === undefined) {
            throw new Error(
                `Unknown variable: ${name}`
            );
        }

        this.pushValue();

        this.emit(
            `    mov rax, [rbp - ${offset}]`
        );
    }

    // ================================================================
    // STORE VARIABLE
    // ================================================================

    generateStore(name) {
        if (
            this.variables[name] ===
            undefined
        ) {
            this.stackOffset += 8;

            this.variables[name] =
                this.stackOffset;
        }

        const offset =
            this.variables[name];

        this.emit(
            `    mov [rbp - ${offset}], rax`
        );

        this.valueStack = [];
    }

    // ================================================================
    // ADD
    // ================================================================

    generateAdd() {
        this.emit("    pop rbx");
        this.emit("    add rax, rbx");

        this.valueStack.pop();
    }

    // ================================================================
    // SUB
    // ================================================================

    generateSub() {
        this.emit("    pop rbx");

        /*
         * Stack:
         *
         * rbx = left
         * rax = right
         *
         * result = left - right
         */
        this.emit("    sub rbx, rax");
        this.emit("    mov rax, rbx");

        this.valueStack.pop();
    }

    // ================================================================
    // MUL
    // ================================================================

    generateMul() {
        this.emit("    pop rbx");
        this.emit("    imul rax, rbx");

        this.valueStack.pop();
    }

    // ================================================================
    // DIV
    // ================================================================

    generateDiv() {
        /*
         * left = rbx
         * right = rax
         *
         * idiv divides RDX:RAX by operand.
         */
        this.emit("    pop rbx");

        this.emit("    mov rcx, rax");
        this.emit("    mov rax, rbx");

        this.emit("    cqo");
        this.emit("    idiv rcx");

        this.valueStack.pop();
    }

    // ================================================================
    // CALL
    // ================================================================

    generateCall(info) {
        const argumentCount =
            info.argumentCount || 0;

        /*
         * Top-level call.
         */
        if (this.current === null) {
            this.main.push(
                `    ; call ${info.name} with ${argumentCount} argument(s)`
            );

            /*
             * Windows x64 shadow space.
             */
            this.main.push(
                "    sub rsp, 32"
            );

            this.main.push(
                `    call ${info.name}`
            );

            this.main.push(
                "    add rsp, 32"
            );

            this.callArguments = [];

            return;
        }

        /*
         * Nested function call.
         */
        this.emit(
            "    sub rsp, 32"
        );

        this.emit(
            `    call ${info.name}`
        );

        this.emit(
            "    add rsp, 32"
        );

        this.valueStack = [];
    }

    // ================================================================
    // PRINT
    // ================================================================

    generatePrint() {
        /*
         * Keep the value across printf.
         */
        this.emit(
            "    sub rsp, 40"
        );

        this.emit(
            "    mov [rsp + 32], rax"
        );

        /*
         * printf(format, value)
         *
         * Windows x64:
         * RCX = first argument
         * RDX = second argument
         */
        this.emit(
            "    lea rcx, [format]"
        );

        this.emit(
            "    mov rdx, rax"
        );

        this.emit(
            "    call printf"
        );

        this.emit(
            "    mov rax, [rsp + 32]"
        );

        this.emit(
            "    add rsp, 40"
        );
    }

    // ================================================================
    // VALUE STACK
    // ================================================================

    pushValue() {
        if (this.valueStack.length > 0) {
            this.emit(
                "    push rax"
            );
        }

        this.valueStack.push(true);
    }

    // ================================================================
    // ARGUMENT REGISTERS
    // ================================================================

    getArgumentRegister(index) {
        const registers = [
            "rcx",
            "rdx",
            "r8",
            "r9"
        ];

        return registers[index];
    }
}

export default X86Generator;