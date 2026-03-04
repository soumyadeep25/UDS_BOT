import dotenv from "dotenv";
import express from "express";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
//import { AgentExecutor, createToolCallingAgent }
// from "langchain/agents";
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { z } from "zod";
import path from "path";

dotenv.config();
const port = 3000;
const app = express();
app.use(express.json());

const dirname = path.resolve()

const model = new ChatGoogleGenerativeAI({
    model: "models/gemini-2.5-flash",
    maxOutputTokens: 2048,
    temperature: 0.7,
    apikey: process.env.GOOGLE_API_KEY,
})

const getMenuTool = new DynamicStructuredTool({
    name: "getMenuTool",
    description: "Returns the final answer for today's request for the given category (Officer_table,opt_out,typecode,plancode)",
    schema: z.object({
        category: z.string().describe('Type of Service Request. Example officer_table,opt_out,plancode,typecode')

    }),
    func: async ({ category }) => {
        const requests = {
            officer_table: "okay great you have officer table so first go to confluence page you have to go to perm.tft.coforge.jcl  Then run offcopy this will copy dataset from old gdg to new gdg open the Temp.tft.mail.officer in edit mode enter the officer number and name and then save it and run sasoff then go to spool open saslist take a snapshot and you are done with your task for more you can refer the confluence page",
            opt_out: "So you have opt_out request so open perm.tft.coforge.jcl go to erlycopy and run it this will copy from old GDG to new GDG and then open TEMP.TFT.OPTOUT enter the 10 digit accountnumber and then compare the new gdg and temp.tft.optout in 3.13 i.e superce",
            typecode: "Type code generallly is changing account from 53 momentum ck To enhanced Ck so here create a Temp misc file first will be your bank affiliate then 11 digit account number and then type code 206",
            plancode: "This is a bulk request so generally here you have to concatenate the bank_affiliate account number its type code and then account plancode typecode in the end it will be 19 digit and you have to FTP it to mainframe and run the t317epdt job "

        }
        return requests[category.toLowerCase()] || "Please take the help of Your Lead";
    },
})

const prompt = ChatPromptTemplate.fromMessages([
    ["system", "You are a helpful assistant that uses tools when needed"],
    ["human", "{input}"],
    ["ai", "{agent_scratchpad}"]
])

const agent = await createToolCallingAgent({
    llm: model,
    tools: [getMenuTool],
    prompt
})

const executor = await AgentExecutor.fromAgentAndTools({
    agent,
    tools: [getMenuTool],
    verbose: true,
    maxIterations: 5,
    returnIntermediateSteps: true,

});
app.get('/', (req, res) => {
    return res.sendFile(path.join(dirname, 'public', 'index.html'));

})
app.post('/api/chat', async (req, res) => {
    const userinput = req.body.input;
    console.log("userinput :", userinput);
    try {
        const response = await executor.invoke({ input: userinput })
        console.log("Agent full Response:", response);
        const data = response.intermediatesteps[0].observation
        if (response.output && response.output != 'Agent stopped due to multiple iterations') {
            return res.json({ output: response.output });
        } else if (data != null) {
            return res.json({ output: data });
            // }
        }
        res.status(500).json({ output: "Agent couldn't find valid answer" })



        // return res.json({output: response.output})

    }
    catch (err) {
        console.log("Error during agent execution", err);
        res.status(500).json({
            output: "something went wrong"
        })

    }

})
app.listen(port, () => {
    console.log(`Server is runing in port http://localhost${port}`);
})