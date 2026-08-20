default rel

extern printf

global main

section .data

format db "%lld", 10, 0

section .text

main:
    push rbp
    mov rbp, rsp
    sub rsp, 32
    mov rcx, 10
    mov rdx, 20
    ; call add with 2 argument(s)
    sub rsp, 32
    call add
    add rsp, 32
    xor eax, eax
    mov rsp, rbp
    pop rbp
    ret

add:
    push rbp
    mov rbp, rsp
    sub rsp, 64
    mov [rbp - 8], rcx
    mov [rbp - 16], rdx
    mov rax, [rbp - 8]
    push rax
    mov rax, [rbp - 16]
    pop rbx
    add rax, rbx
    mov [rbp - 24], rax
    mov rax, [rbp - 24]
    sub rsp, 40
    mov [rsp + 32], rax
    lea rcx, [format]
    mov rdx, rax
    call printf
    mov rax, [rsp + 32]
    add rsp, 40
    mov rsp, rbp
    pop rbp
    ret
