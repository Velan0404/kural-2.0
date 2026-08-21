default rel

global main

section .text

main:
    push rbp
    mov rbp, rsp
    sub rsp, 32
    mov rax, 10
    mov rcx, rax
    mov rax, 20
    mov rdx, rax
    ; call add with 2 argument(s)
    sub rsp, 32
    call add
    add rsp, 32
    mov rcx, 0
    sub rsp, 32
    call [ExitProcess_IAT]

add:
    push rbp
    mov rbp, rsp
    sub rsp, 64
    mov [rbp - 8], rcx
    mov [rbp - 16], rdx
    mov rax, [rbp - 8]
    mov rbx, [rbp - 16]
    add rax, rbx
    mov [rbp - 24], rax
    mov rax, [rbp - 24]
    ; krlout: value is in rax
    call _krl_print_int
    mov rsp, rbp
    pop rbp
    ret

_krl_print_int:
    push rbp
    mov rbp, rsp
    sub rsp, 80
    push rbx
    mov [rbp - 8], rax
    mov r8, rbp
    mov rax, 10
    sub r8, rax
    mov rdx, rbp
    mov rax, 9
    sub rdx, rax
    mov rax, 10
    mov [rdx], al
    mov rdx, rbp
    mov rax, 10
    sub rdx, rax
    mov rax, 13
    mov [rdx], al
    mov r9, 2
    mov rax, [rbp - 8]
    cmp rax, 0
    jge .L_pos
    mov rbx, rax
    mov rax, 0
    sub rax, rbx
.L_pos:
    mov rbx, 10
.L_loop:
    mov rcx, 1
    sub r8, rcx
    mov rcx, 1
    add r9, rcx
    mov rdx, 0
    cqo
    idiv rbx
    mov rcx, 48
    add rdx, rcx
    mov [r8], dl
    cmp rax, 0
    jnz .L_loop
    mov rcx, [rbp - 8]
    cmp rcx, 0
    jge .L_write
    mov rcx, 1
    sub r8, rcx
    mov rcx, 1
    add r9, rcx
    mov rdx, 45
    mov [r8], dl
.L_write:
    mov rcx, -11
    sub rsp, 32
    call [GetStdHandle_IAT]
    add rsp, 32
    mov rbx, rax
    mov rcx, rbx
    mov rdx, r8
    mov r8, r9
    mov r9, rbp
    mov rax, 48
    sub r9, rax
    sub rsp, 48
    mov rax, 0
    mov [rsp + 32], rax
    call [WriteFile_IAT]
    add rsp, 48
    mov rax, [rbp - 8]
    pop rbx
    mov rsp, rbp
    pop rbp
    ret
