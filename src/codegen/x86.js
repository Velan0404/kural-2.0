class X86Generator {

    constructor() {
        this.output = [];
        this.variables = {};
        this.stackOffset = 0;
    }

    generate(ir) {

        this.output = [];
        this.variables = {};
        this.stackOffset = 0;

        for (const instruction of ir) {
            this.generateInstruction(instruction);
        }

        return this.emit();
    }

    emit() {
        return this.output.join("\n");
    }

    generateInstruction(ir) {

        switch (ir.op) {

            case "FUNCTION":
                this.generateFunction(ir.value);
                break;

            case "PARAM":
                this.generateParam(ir.value);
                break;

            case "END_FUNCTION":
                this.generateEndFunction();
                break;

            case "CONST":
                this.generateConst(ir.value);
                break;

            case "LOAD":
                this.generateLoad(ir.value);
                break;

            case "STORE":
                this.generateStore(ir.value);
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
                this.generateCall(ir.value);
                break;

            case "PRINT":
                this.generatePrint();
                break;

            default:
                throw new Error(
                    `Unknown IR instruction: ${ir.op}`
                );
        }
    }

    generateFunction(name) {

        this.output.push(`${name}:`);
        this.output.push("    push rbp");
        this.output.push("    mov rbp, rsp");

        this.variables = {};
        this.stackOffset = 0;
    }

    generateParam(name) {

        this.stackOffset += 8;

        this.variables[name] = this.stackOffset;

        this.output.push(
            `    ; parameter ${name}`
        );
    }

    generateEndFunction() {

        this.output.push("    mov rsp, rbp");
        this.output.push("    pop rbp");
        this.output.push("    ret");
        this.output.push("");
    }

    generateConst(value) {

        this.output.push(
            `    mov rax, ${value}`
        );
    }

    generateLoad(name) {

        const offset = this.variables[name];

        if (offset === undefined) {
            throw new Error(
                `Unknown variable: ${name}`
            );
        }

        this.output.push(
            `    mov rax, [rbp - ${offset}]`
        );
    }

    generateStore(name) {

        if (this.variables[name] === undefined) {
            this.stackOffset += 8;
            this.variables[name] = this.stackOffset;
        }

        const offset = this.variables[name];

        this.output.push(
            `    mov [rbp - ${offset}], rax`
        );
    }

    generateAdd() {

        this.output.push(
            "    add rax, rbx"
        );
    }

    generateSub() {

        this.output.push(
            "    sub rax, rbx"
        );
    }

    generateMul() {

        this.output.push(
            "    imul rax, rbx"
        );
    }

    generateDiv() {

        this.output.push(
            "    cqo"
        );

        this.output.push(
            "    idiv rbx"
        );
    }

    generateCall(info) {

        const name = info.name;

        this.output.push(
            `    call ${name}`
        );
    }

    generatePrint() {

        this.output.push(
            "    ; print value in rax"
        );
    }
}

export default X86Generator;