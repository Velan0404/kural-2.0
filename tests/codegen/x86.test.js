import X86Generator from "../../src/codegen/x86.js";

describe("X86 Generator", () => {

    test("generates CONST", () => {

        const ir = [
            { op: "CONST", value: 10 }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== CONST ==========");
        console.log(assembly);

        expect(assembly).toContain("mov rax, 10");
    });


    test("generates ADD", () => {

        const ir = [
            { op: "CONST", value: 10 },
            { op: "CONST", value: 20 },
            { op: "ADD", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== ADD ==========");
        console.log(assembly);

        expect(assembly).toContain("mov rax, 10");
        expect(assembly).toContain("mov rax, 20");
        expect(assembly).toContain("add rax, rbx");
    });


    test("generates SUB", () => {

        const ir = [
            { op: "SUB", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== SUB ==========");
        console.log(assembly);

        expect(assembly).toContain("sub rax, rbx");
    });


    test("generates MUL", () => {

        const ir = [
            { op: "MUL", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== MUL ==========");
        console.log(assembly);

        expect(assembly).toContain("imul rax, rbx");
    });


    test("generates DIV", () => {

        const ir = [
            { op: "DIV", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== DIV ==========");
        console.log(assembly);

        expect(assembly).toContain("cqo");
        expect(assembly).toContain("idiv rbx");
    });


    test("generates function", () => {

        const ir = [
            { op: "FUNCTION", value: "add" },
            { op: "END_FUNCTION", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== FUNCTION ==========");
        console.log(assembly);

        expect(assembly).toContain("add:");
        expect(assembly).toContain("push rbp");
        expect(assembly).toContain("mov rbp, rsp");
        expect(assembly).toContain("pop rbp");
        expect(assembly).toContain("ret");
    });


    test("generates parameters", () => {

        const ir = [
            { op: "FUNCTION", value: "add" },
            { op: "PARAM", value: "a" },
            { op: "PARAM", value: "b" },
            { op: "END_FUNCTION", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== PARAMETERS ==========");
        console.log(assembly);

        expect(assembly).toContain("; parameter a");
        expect(assembly).toContain("; parameter b");
    });


    test("generates variable STORE and LOAD", () => {

        const ir = [
            { op: "FUNCTION", value: "add" },
            { op: "CONST", value: 10 },
            { op: "STORE", value: "result" },
            { op: "LOAD", value: "result" },
            { op: "END_FUNCTION", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== LOAD / STORE ==========");
        console.log(assembly);

        expect(assembly).toContain("mov rax, 10");
        expect(assembly).toContain("[rbp - 8]");
    });


    test("generates function CALL", () => {

        const ir = [
            {
                op: "CALL",
                value: {
                    name: "add",
                    argumentCount: 2
                }
            }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== CALL ==========");
        console.log(assembly);

        expect(assembly).toContain("call add");
    });


    test("generates PRINT instruction", () => {

        const ir = [
            { op: "PRINT", value: null }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== PRINT ==========");
        console.log(assembly);

        expect(assembly).toContain("; print value in rax");
    });


    test("generates complete add function IR", () => {

        const ir = [
            { op: "FUNCTION", value: "add" },

            { op: "PARAM", value: "a" },
            { op: "PARAM", value: "b" },

            { op: "LOAD", value: "a" },
            { op: "LOAD", value: "b" },

            { op: "ADD", value: null },

            { op: "STORE", value: "result" },

            { op: "LOAD", value: "result" },

            { op: "PRINT", value: null },

            { op: "END_FUNCTION", value: null },

            { op: "CONST", value: 10 },
            { op: "CONST", value: 20 },

            {
                op: "CALL",
                value: {
                    name: "add",
                    argumentCount: 2
                }
            }
        ];

        const generator = new X86Generator();
        const assembly = generator.generate(ir);

        console.log("\n========== COMPLETE PROGRAM ==========");
        console.log(assembly);

        expect(assembly).toContain("add:");
        expect(assembly).toContain("push rbp");
        expect(assembly).toContain("mov rbp, rsp");
        expect(assembly).toContain("call add");
        expect(assembly).toContain("ret");
    });

});