import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import Lexer from "./lexer/lexer.js";
import Parser from "./parser/parser.js";
import Analyzer from "./semantic/analyzer.js";

import IRBuilder from "./ir/builder.js";
import X86Generator from "./codegen/x86.js";
import KuralAssembler from "./codegen/assembly.js";
import NativeExecutableBuilder from "./codegen/executable.js";

function printUsage() {

    console.log("");
    console.log("KURAL COMPILER");
    console.log("");
    console.log("Usage:");
    console.log("");
    console.log("  node src/cli.js <file.krl>");
    console.log("");
    console.log("Example:");
    console.log("");
    console.log("  node src/cli.js examples/add.krl");
    console.log("");
}

function getOutputDirectory() {

    const currentFile =
        fileURLToPath(import.meta.url);

    const projectRoot =
        path.resolve(
            path.dirname(currentFile),
            ".."
        );

    const outputDirectory =
        path.join(
            projectRoot,
            "output"
        );

    fs.mkdirSync(
        outputDirectory,
        {
            recursive: true
        }
    );

    return outputDirectory;
}

function compile(inputFile) {


    if (!fs.existsSync(inputFile)) {

        throw new Error(
            `Input file not found: ${inputFile}`
        );
    }


    const inputAbsolutePath =
        path.resolve(inputFile);


    if (path.extname(inputAbsolutePath) !== ".krl") {

        throw new Error(
            "Input file must have a .krl extension."
        );
    }

    const source =
        fs.readFileSync(
            inputAbsolutePath,
            "utf8"
        );


    const inputName =
        path.basename(
            inputAbsolutePath,
            ".krl"
        );


    const outputDirectory =
        getOutputDirectory();


    const assemblyFile =
        path.join(
            outputDirectory,
            `${inputName}.asm`
        );


    const machineCodeFile =
        path.join(
            outputDirectory,
            `${inputName}.bin`
        );


    const executableFile =
        path.join(
            outputDirectory,
            `${inputName}.exe`
        );

    console.log("");
    console.log("             KURAL COMPILER");
    console.log("");
    console.log(`Input: ${inputAbsolutePath}`);
    console.log("");


    console.log("[1/8] Lexical analysis...");

    const lexer =
        new Lexer(source);


    const tokens =
        lexer.tokenizeAll();


    console.log(
        `      ${tokens.length} tokens generated`
    );


    console.log("[2/8] Parsing...");


    const parser =
        new Parser(tokens);


    const ast =
        parser.parseProgram();


    console.log(
        "      AST generated"
    );


    console.log(
        "[3/8] Semantic analysis..."
    );


    const analyzer =
        new Analyzer(ast);


    analyzer.analyze();


    console.log(
        "      Semantic analysis passed"
    );


    console.log(
        "[4/8] Generating IR..."
    );


    const irBuilder =
        new IRBuilder();


    const ir =
        irBuilder.build(ast);


    console.log(
        `      ${ir.length} IR instructions generated`
    );


    console.log("");
    console.log("---------- IR ----------");
    console.log("");

    console.log(
        JSON.stringify(
            ir,
            null,
            2
        )
    );

    console.log("");
    console.log("------------------------");
    console.log("");

    console.log(
        "[5/8] Generating x86-64 assembly..."
    );


    const generator =
        new X86Generator();


    const assembly =
        generator.generate(ir);


    console.log(
        "      Assembly generated"
    );

    console.log("");
    console.log("------ X86-64 ASM ------");
    console.log("");

    console.log(
        assembly
    );

    console.log("");
    console.log("------------------------");
    console.log("");

    console.log(
        "[6/8] Writing assembly source..."
    );


    fs.writeFileSync(
        assemblyFile,
        assembly,
        "utf8"
    );


    console.log(
        `      Assembly source: ${assemblyFile}`
    );

    console.log(
        "[7/8] Running Kural native assembler..."
    );


    const assembler =
        new KuralAssembler();


    const assembled =
        assembler.assemble(
            assembly
        );


    const machineCode =
        assembled.text;


    fs.writeFileSync(
        machineCodeFile,
        machineCode
    );


    console.log(
        `      Machine code: ${machineCode.length} bytes`
    );


    console.log(
        `      Binary: ${machineCodeFile}`
    );


    console.log(
        "[8/8] Building native Windows executable..."
    );


    const executableBuilder =
        new NativeExecutableBuilder();


    const executable =
        executableBuilder.build({
            assembly,
            machineCode,
            outputFile: executableFile,
            fixups: assembled.fixups
        });


 
    console.log("");
    console.log(
        "========================================"
    );

    console.log(
        "        KURAL COMPILATION SUCCESS"
    );

    console.log(
        "========================================"
    );

    console.log("");

    console.log(
        `Source:      ${inputAbsolutePath}`
    );

    console.log(
        `Assembly:    ${assemblyFile}`
    );

    console.log(
        `MachineCode: ${machineCodeFile}`
    );

    console.log(
        `Executable:  ${executable}`
    );

    console.log("");

    console.log(
        "Native compiler pipeline completed."
    );

    console.log("");

    return {
        inputFile: inputAbsolutePath,

        tokens,

        ast,

        ir,

        assembly,

        machineCode,

        assemblyFile,

        machineCodeFile,

        executableFile: executable
    };
}



try {

    const inputFile =
        process.argv[2];


    if (!inputFile) {

        printUsage();

        process.exit(1);
    }


    compile(inputFile);


} catch (error) {

    console.error("");

    console.error(
        "Kural compilation failed."
    );

    console.error("");

    console.error(
        error.message
    );

    console.error("");

    if (error.stack) {

        console.error(
            error.stack
        );
    }

    process.exit(1);
}