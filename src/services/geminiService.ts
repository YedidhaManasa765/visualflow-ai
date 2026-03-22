import { GoogleGenAI, Type } from "@google/genai";
import { GeminiFlowResponse } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const FLOW_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    nodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          data: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING }
            },
            required: ["label"]
          },
          type: { type: Type.STRING, description: "One of: 'input', 'default', 'output'" },
          position: {
            type: Type.OBJECT,
            properties: {
              x: { type: Type.NUMBER },
              y: { type: Type.NUMBER }
            },
            required: ["x", "y"]
          }
        },
        required: ["id", "data", "position"]
      }
    },
    edges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          source: { type: Type.STRING },
          target: { type: Type.STRING },
          label: { type: Type.STRING },
          animated: { type: Type.BOOLEAN }
        },
        required: ["id", "source", "target"]
      }
    }
  },
  required: ["nodes", "edges"]
};

export async function generateFlowFromText(prompt: string): Promise<GeminiFlowResponse> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Convert the following idea into a structured flowchart with nodes and edges. 
      Nodes should have logical positions (x, y) to avoid overlap. 
      Use 'input' for starting nodes, 'output' for ending nodes, and 'default' for others.
      
      Idea: ${prompt}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: FLOW_SCHEMA
      }
    });

    const data = JSON.parse(response.text || '{}');
    if (!data.nodes || !data.edges) {
      throw new Error("Invalid response format from AI");
    }
    return data;
  } catch (error) {
    console.error("AI Generation failed:", error);
    throw error;
  }
}

export async function generateFlowFromImage(base64Image: string): Promise<GeminiFlowResponse> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image.split(",")[1]
            }
          },
          {
            text: "Analyze this image of a diagram or handwritten workflow and convert it into a structured flowchart JSON. Nodes should have logical positions (x, y)."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: FLOW_SCHEMA
      }
    });

    const data = JSON.parse(response.text || '{}');
    if (!data.nodes || !data.edges) {
      throw new Error("Invalid response format from AI");
    }
    return data;
  } catch (error) {
    console.error("Image processing failed:", error);
    throw error;
  }
}

export async function suggestMissingSteps(nodes: any[], edges: any[]): Promise<GeminiFlowResponse> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this existing flowchart and suggest improvements or missing steps. 
      Return the FULL updated flowchart (nodes and edges).
      
      Current Nodes: ${JSON.stringify(nodes)}
      Current Edges: ${JSON.stringify(edges)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: FLOW_SCHEMA
      }
    });

    const data = JSON.parse(response.text || '{}');
    if (!data.nodes || !data.edges) {
      throw new Error("Invalid response format from AI");
    }
    return data;
  } catch (error) {
    console.error("Suggestions failed:", error);
    throw error;
  }
}

export async function flowToCode(nodes: any[], edges: any[]): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Convert this flowchart into pseudocode and basic backend logic (Node.js/Express).
    
    Nodes: ${JSON.stringify(nodes)}
    Edges: ${JSON.stringify(edges)}`
  });

  return response.text;
}
