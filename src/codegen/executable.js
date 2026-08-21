import fs from "fs";
import path from "path";
import PEBuilder from "./pe.js";

class KuralExecutableBuilder {
    constructor(options = {}) {
        this.imageBase = options.imageBase ?? 0x140000000;
        this.sectionAlignment = options.sectionAlignment ?? 0x1000;
        this.fileAlignment = options.fileAlignment ?? 0x200;
    }

    build(options, arg2) {
        let machineCode, outputFile, fixups;

        if (options && typeof options === "object" && !Buffer.isBuffer(options)) {
            machineCode = options.machineCode;
            outputFile = options.outputFile;
            fixups = options.fixups;
        } else {
            machineCode = options;
            outputFile = arg2;
        }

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

        const outputDirectory = path.dirname(outputFile);
        fs.mkdirSync(outputDirectory, { recursive: true });

        const peBuilder = new PEBuilder({
            imageBase: this.imageBase,
            sectionAlignment: this.sectionAlignment,
            fileAlignment: this.fileAlignment
        });

        const executable = peBuilder.build(machineCode, fixups || []);

        fs.writeFileSync(outputFile, executable);

        if (!fs.existsSync(outputFile)) {
            throw new Error(
                "Kural PE writer failed to create executable."
            );
        }

        const stats = fs.statSync(outputFile);
        if (stats.size === 0) {
            throw new Error(
                "Kural PE writer created an empty executable."
            );
        }

        return {
            executableFile: outputFile,
            size: stats.size,
            toString() {
                return this.executableFile;
            }
        };
    }
}

export default KuralExecutableBuilder;