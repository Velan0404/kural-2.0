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

    // PROGRAM

    emitProgram() {
        this.output.push("default rel");
        this.output.push("");

        this.output.push("global main");
        this.output.push("");

        this.output.push("section .text");
        this.output.push("");

        // MAIN

        this.output.push("main:");
        this.output.push("    push rbp");
        this.output.push("    mov rbp, rsp");

      
        this.output.push("    sub rsp, 32");

        for (const line of this.main) {
            this.output.push(line);
        }

        // Native exit via ExitProcess
        this.output.push("    mov rcx, 0");
        this.output.push("    sub rsp, 32");
        this.output.push("    call [ExitProcess_IAT]");
        this.output.push("");

        // FUNCTIONS

        for (const functionCode of this.functions) {
            this.output.push(...functionCode);
            this.output.push("");
        }

        // RUNTIME HELPER: _krl_print_int
        this.output.push("_krl_print_int:");
        this.output.push("    push rbp");
        this.output.push("    mov rbp, rsp");
        this.output.push("    sub rsp, 80");
        this.output.push("    push rbx");
        this.output.push("    mov [rbp - 8], rax");
        this.output.push("    mov r8, rbp");
        this.output.push("    mov rax, 10");
        this.output.push("    sub r8, rax");
        this.output.push("    mov rdx, rbp");
        this.output.push("    mov rax, 9");
        this.output.push("    sub rdx, rax");
        this.output.push("    mov rax, 10");
        this.output.push("    mov [rdx], al");
        this.output.push("    mov rdx, rbp");
        this.output.push("    mov rax, 10");
        this.output.push("    sub rdx, rax");
        this.output.push("    mov rax, 13");
        this.output.push("    mov [rdx], al");
        this.output.push("    mov r9, 2");
        this.output.push("    mov rax, [rbp - 8]");
        this.output.push("    cmp rax, 0");
        this.output.push("    jge .L_pos");
        this.output.push("    mov rbx, rax");
        this.output.push("    mov rax, 0");
        this.output.push("    sub rax, rbx");
        this.output.push(".L_pos:");
        this.output.push("    mov rbx, 10");
        this.output.push(".L_loop:");
        this.output.push("    mov rcx, 1");
        this.output.push("    sub r8, rcx");
        this.output.push("    mov rcx, 1");
        this.output.push("    add r9, rcx");
        this.output.push("    mov rdx, 0");
        this.output.push("    cqo");
        this.output.push("    idiv rbx");
        this.output.push("    mov rcx, 48");
        this.output.push("    add rdx, rcx");
        this.output.push("    mov [r8], dl");
        this.output.push("    cmp rax, 0");
        this.output.push("    jnz .L_loop");
        this.output.push("    mov rcx, [rbp - 8]");
        this.output.push("    cmp rcx, 0");
        this.output.push("    jge .L_write");
        this.output.push("    mov rcx, 1");
        this.output.push("    sub r8, rcx");
        this.output.push("    mov rcx, 1");
        this.output.push("    add r9, rcx");
        this.output.push("    mov rdx, 45");
        this.output.push("    mov [r8], dl");
        this.output.push(".L_write:");
        this.output.push("    mov rcx, -11");
        this.output.push("    sub rsp, 32");
        this.output.push("    call [GetStdHandle_IAT]");
        this.output.push("    add rsp, 32");
        this.output.push("    mov rbx, rax");
        this.output.push("    mov rcx, rbx");
        this.output.push("    mov rdx, r8");
        this.output.push("    mov r8, r9");
        this.output.push("    mov r9, rbp");
        this.output.push("    mov rax, 48");
        this.output.push("    sub r9, rax");
        this.output.push("    sub rsp, 48");
        this.output.push("    mov rax, 0");
        this.output.push("    mov [rsp + 32], rax");
        this.output.push("    call [WriteFile_IAT]");
        this.output.push("    add rsp, 48");
        this.output.push("    mov rax, [rbp - 8]");
        this.output.push("    pop rbx");
        this.output.push("    mov rsp, rbp");
        this.output.push("    pop rbp");
        this.output.push("    ret");
        this.output.push("");
    }

    // EMIT

    emit(line) {
        if (!this.current) {
            this.main.push(line);
            return;
        }

        this.current.push(line);
    }

    // IR DISPATCH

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

    // PARAMETERS

    generateParam(name) {
       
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

    // END FUNCTION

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

    // CONSTANT

    generateConst(value) {
        if (this.current === null) {
            const register =
                this.getArgumentRegister(
                    this.callArguments.length
                );

            if (register) {
                this.main.push(`    mov rax, ${value}`);
                this.main.push(`    mov ${register}, rax`);
                this.callArguments.push(true);
                return;
            }
        }

        const reg = this.valueStack.length > 0 ? "rbx" : "rax";
        this.emit(`    mov ${reg}, ${value}`);
        this.valueStack.push(true);
    }

    // LOAD VARIABLE

    generateLoad(name) {
        const offset =
            this.variables[name];

        if (offset === undefined) {
            throw new Error(
                `Unknown variable: ${name}`
            );
        }

        const reg = this.valueStack.length > 0 ? "rbx" : "rax";
        this.emit(`    mov ${reg}, [rbp - ${offset}]`);
        this.valueStack.push(true);
    }

    // STORE VARIABLE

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

    // ADD

    generateAdd() {
        this.emit("    add rax, rbx");
        this.valueStack = [];
    }

    // SUB

    generateSub() {
        this.emit("    sub rax, rbx");
        this.valueStack = [];
    }

    // MUL

    generateMul() {
        this.emit("    imul rax, rbx");
        this.valueStack = [];
    }

    // DIV

    generateDiv() {
        this.emit("    cqo");
        this.emit("    idiv rbx");
        this.valueStack = [];
    }

    // CALL

    generateCall(info) {
        const argumentCount =
            info.argumentCount || 0;

       
        if (this.current === null) {
            this.main.push(
                `    ; call ${info.name} with ${argumentCount} argument(s)`
            );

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

    // PRINT

    generatePrint() {
        this.emit("    ; krlout: value is in rax");
        this.emit("    call _krl_print_int");
    }

   // VALUE STACK

    pushValue() {
        // No-op in register-based generation
    }

    // ARGUMENT REGISTERS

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