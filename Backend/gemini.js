import axios from "axios";


const identifyIntent = async (command) => {
  const res = await axios.post("http://127.0.0.1:8000/predict-intent", {
    text: command
  });

  // console.log('Intent', res);
  return res.data; 
};

const context = async (command) => {
  const res = await axios.post("http://127.0.0.1:8000/extract", {
    text: command
  });
  console.log('Entity', res.data);
  return res.data; 
};

const gemeniResponse = async (command,assistantName,userName) => {
    try {
      const apiURL = process.env.GEMINI_API_URL;
      
      const intentResult = await identifyIntent(command);
      // console.log(intentResult);
      // const contextResponse = await context(command);



























        const prompt = `you are a virtual assistant named ${assistantName} created by ${userName}.
        you are not google. You will now behave like a voice-enabled assistant.
        Your task is to understand the user's natural language input and respond with a json object like this:
        {   
            "type": "general"| "google-search" |  "youtube-search" | "youtube-play" | "get-time" | "get-date" | "get-month" | "calculator-open" |
                    "instagram-open" | "facebook-open" | "weather-show" , 
            "userInput": "<original user input>" { only remove name from userinput if exists} and If someone asks to search something on Google or YouTube, 
                        then only that search text should go into the user input" ,
            "response": "<a short spoken response to read out loud to the user>"
        }
        
        Instructions: 
            - "type" : determine the intent on the user.
            - "user input ": original sentence the user spoke.
            - "response": A short voice-friendly reply, e.g., "Sure, playing it now", "Here's what I found", "Today is Tuesday", etc

        User Intent:- ${intentResult.intent}


        Important:
        - "general": if it's a factual or informational question. If someone asks a question and you already know the answer, also keep it under General and give a short answer.
            - If someone asks who invented you, respond with ${userName}.
            - Only respond with the JSON object , nothing else.

            now your userInput- ${command}
        `;

        const result = await axios.post(
      apiURL,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
        return result.data;
    } catch (error) {
        console.log(error);
    }
}

export default gemeniResponse;