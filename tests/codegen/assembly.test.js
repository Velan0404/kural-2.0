import KuralAssembler from "../../src/codegen/assembly.js";

describe("Kural Assembler - Full x86-64", () => {

    test("assembles a complete Kural-style function", () => {

        const assembler = new KuralAssembler();

        const assembly = `
add:
    push rbp
    mov rbp, rsp
    sub rsp, 32

    mov [rbp - 8], rcx
    mov [rbp - 16], rdx

    mov rax, [rbp - 8]
    push rax

    mov rax, [rbp - 16]
    pop rbx

    add rax, rbx

    mov [rbp - 24], rax
    mov rax, [rbp - 24]

    mov rsp, rbp
    pop rbp
    ret
`;

        const result = assembler.assemble(assembly);

        expect(result).toBeDefined();
        expect(result.text).toBeInstanceOf(Buffer);
        expect(result.text.length).toBeGreaterThan(0);

        console.log("\n========== FULL MACHINE CODE ==========\n");
        console.log(result.text);
        console.log("\nBytes:", result.text.length);
    });


    test("assembles arithmetic instructions", () => {

        const assembler = new KuralAssembler();

        const assembly = `
    mov rax, 10
    mov rbx, 20
    add rax, rbx
    sub rax, rbx
    imul rax, rbx
    cqo
    idiv rbx
    ret
`;

        const result = assembler.assemble(assembly);

        expect(result.text).toBeInstanceOf(Buffer);
        expect(result.text.length).toBeGreaterThan(0);

        console.log("\n========== ARITHMETIC MACHINE CODE ==========\n");
        console.log(result.text);
    });


    test("assembles function call", () => {

        const assembler = new KuralAssembler();

        const assembly = `
main:
    push rbp
    mov rbp, rsp

    mov rcx, 10
    mov rdx, 20

    call add

    mov rsp, rbp
    pop rbp
    ret

add:
    push rbp
    mov rbp, rsp

    mov rax, rcx
    add rax, rdx

    mov rsp, rbp
    pop rbp
    ret
`;

        const result = assembler.assemble(assembly);

        expect(result.text).toBeInstanceOf(Buffer);
        expect(result.text.length).toBeGreaterThan(0);

        console.log("\n========== FUNCTION CALL MACHINE CODE ==========\n");
        console.log(result.text);
    });


    test("writes complete machine code to a binary file", () => {

        const assembler = new KuralAssembler();

        const assembly = `
main:
    mov rax, 10
    mov rbx, 20
    add rax, rbx
    ret
`;

        const result = assembler.assemble(assembly);

        const outputFile = assembler.write(
            result.text,
            "output/full-test.text"
        );

        expect(outputFile).toBeDefined();

        console.log("\n========== OUTPUT ==========\n");
        console.log(outputFile);
        console.log("Machine code bytes:", result.text);
    });


    test("rejects unsupported instructions", () => {

        const assembler = new KuralAssembler();

        expect(() => {
            assembler.assemble(`
                xyz rax, rbx
            `);
        }).toThrow();
    });

});