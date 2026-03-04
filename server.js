// import dotenv from "dotenv";
// import express from "express";
// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
// import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
// import { DynamicStructuredTool } from "@langchain/core/tools";
// import { ChatPromptTemplate } from "@langchain/core/prompts";
// import { z } from "zod";
// import path from "path";

// dotenv.config();

// const port = 3000;
// const app = express();
// app.use(express.json());

// const dirname = path.resolve();


// // ✅ MODEL (IMPORTANT FIXES HERE)
// const model = new ChatGoogleGenerativeAI({
//     model: "models/gemini-2.5-flash",  // ✅ Safe model for AI Studio key
//     temperature: 0.7,
//     maxOutputTokens: 2048,
//     apiKey: process.env.GOOGLE_API_KEY, // ✅ correct property
// });


// // ✅ TOOL
// const getMenuTool = new DynamicStructuredTool({
//     name: "getMenuTool",
//     description:
//         "Returns the final answer for today's request for the given category (officer_table,opt_out,typecode,plancode)",
//     schema: z.object({
//         category: z
//             .string()
//             .describe(
//                 "Type of Service Request. Example officer_table,opt_out,plancode,typecode"
//             ),
//     }),

//     func: async ({ category }) => {
//         const requests = {
//             officer_table:
//                 "Go to perm.tft.coforge.jcl. Run OFFCOPY to copy dataset from old GDG to new GDG. Open TEMP.TFT.MAIL.OFFICER in edit mode, enter officer number and name, save, run SASOFF, go to spool, open SASLIST, take snapshot. Task complete.",

//             opt_out:
//                 "Open perm.tft.coforge.jcl. Run ERLYCOPY. Open TEMP.TFT.OPTOUT, enter 10 digit account number, then compare new GDG and TEMP.TFT.OPTOUT in 3.13 (superce).",

//             typecode:
//                 "Create Temp misc file. Enter bank affiliate, 11 digit account number, then type code 206.",

//             plancode:
//                 "Concatenate bank affiliate + account number + type code + plancode (19 digit). FTP to mainframe and run T317EPDT job.",
//         };

//         return (
//             requests[category.toLowerCase()] ||
//             "Please take the help of your Lead."
//         );
//     },
// });


// // ✅ PROMPT (Force tool usage)
// const prompt = ChatPromptTemplate.fromMessages([
//     [
//         "system",
//         `
// You are a banking L1 support assistant.
// If the user asks about officer table, opt_out, typecode, or plancode,
// you MUST call the getMenuTool.
// Do not answer from your own knowledge.
// Always use the tool when relevant.
// `,
//     ],
//     ["human", "{input}"],
//     ["ai", "{agent_scratchpad}"],
// ]);


// // ✅ AGENT
// const agent = await createToolCallingAgent({
//     llm: model,
//     tools: [getMenuTool],
//     prompt,
// });


// // ✅ EXECUTOR
// const executor = await AgentExecutor.fromAgentAndTools({
//     agent,
//     tools: [getMenuTool],
//     verbose: true,
//     maxIterations: 2,
//     returnIntermediateSteps: true,
// });


// // ✅ ROUTES
// app.get("/", (req, res) => {
//     res.sendFile(path.join(dirname, "public", "index.html"));
// });


// app.post("/api/chat", async (req, res) => {
//     const userinput = req.body.input;

//     console.log("User Input:", userinput);

//     try {
//         const response = await executor.invoke({ input: userinput });

//         console.log("Full Agent Response:", response);

//         const data =
//             response.intermediateSteps?.[0]?.observation || null;

//         if (
//             response.output &&
//             response.output !== "Agent stopped due to max iterations"
//         ) {
//             return res.json({ output: response.output });
//         }

//         if (data) {
//             return res.json({ output: data });
//         }

//         return res.status(500).json({
//             output: "Agent could not find a valid answer.",
//         });
//     } catch (err) {
//         // console.log("FULL ERROR:", err);
//         return res.status(500).json({
//             output: err.message,
//         });
//     }
// });


// // ✅ SERVER START
// app.listen(port, () => {
//     console.log(`Server running on http://localhost:${port}`);
// });

import dotenv from "dotenv";
import express from "express";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { z } from "zod";
import path from "path";

dotenv.config();

const port = 3000;
const app = express();
app.use(express.json());

const dirname = path.resolve();


// ✅ MODEL CONFIG (IMPORTANT)
const model = new ChatGoogleGenerativeAI({
    model: "models/gemini-2.5-flash",
    temperature: 0.3,
    maxOutputTokens: 1024,
    apiKey: process.env.GOOGLE_API_KEY,
});


// ✅ TOOL DEFINITION
const getMenuTool = new DynamicStructuredTool({
    name: "getMenuTool",
    description:
        "Returns the final answer for the given category (officer_table,opt_out,typecode,plancode)",

    schema: z.object({
        category: z.string(),
    }),

    func: async ({ category }) => {
        const requests = {
            officer_table:
                "Go to perm.tft.coforge.jcl. Run OFFCOPY to copy dataset from old GDG to new GDG. Open TEMP.TFT.MAIL.OFFICER in edit mode, enter officer number and name, save, run SASOFF, go to spool, open SASLIST, take snapshot. Task complete.",

            opt_out:
                "Open perm.tft.coforge.jcl. Run ERLYCOPY. Open TEMP.TFT.OPTOUT, enter 10 digit account number, then compare new GDG and TEMP.TFT.OPTOUT in 3.13 (superce).",

            typecode:
                "Create Temp misc file. Enter bank affiliate, 11 digit account number, then type code 206.",

            plancode:
                "Concatenate bank affiliate + account number + type code + plancode (19 digit). FTP to mainframe and run T317EPDT job.",
        };

        return requests[category.toLowerCase()] || "Please contact your Lead.";
    },
});


// ✅ FIXED PROMPT (NO MORE LOOPING)
const prompt = ChatPromptTemplate.fromMessages([
    [
        "system",
        `
You are a banking L1 support assistant.

If the user asks about officer table, opt_out, typecode, or plancode,
call the getMenuTool ONCE.

After receiving the tool response,
provide the final answer to the user.

Do NOT call the tool again.
`,
    ],
    ["human", "{input}"],
    ["ai", "{agent_scratchpad}"],
]);


// ✅ CREATE AGENT
const agent = await createToolCallingAgent({
    llm: model,
    tools: [getMenuTool],
    prompt,
});


// ✅ EXECUTOR (LOWER ITERATIONS)
const executor = await AgentExecutor.fromAgentAndTools({
    agent,
    tools: [getMenuTool],
    verbose: true,
    maxIterations: 2, // 🔥 important fix
    returnIntermediateSteps: true,
});


// ✅ ROUTES
app.get("/", (req, res) => {
    res.sendFile(path.join(dirname, "public", "index.html"));
});


// ✅ CHAT ENDPOINT
app.post("/api/chat", async (req, res) => {
    const userinput = req.body.input;

    console.log("User Input:", userinput);

    try {
        const response = await executor.invoke({ input: userinput });

        console.log("Full Agent Response:", response);

        // ✅ If model gives normal answer
        if (
            response.output &&
            response.output !== "Agent stopped due to max iterations."
        ) {
            return res.json({ output: response.output });
        }

        // ✅ If stopped but tool executed → return tool result
        if (response.intermediateSteps?.length > 0) {
            const lastStep =
                response.intermediateSteps[
                response.intermediateSteps.length - 1
                ];

            return res.json({ output: lastStep.observation });
        }

        return res.status(500).json({
            output: "Agent could not find a valid answer.",
        });

    } catch (err) {
        console.log("FULL ERROR:", err);
        return res.status(500).json({
            output: err.message,
        });
    }
});


// ✅ START SERVER
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});