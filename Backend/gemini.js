import axios from "axios";


const identifyIntent = async (command) => {
  const res = await axios.post("http://127.0.0.1:8000/predict-intent", {
    text: command
  });

  console.log('Intent', res);
  return res.data; 
};

const context = async (command) => {
  const res = await axios.post("http://127.0.0.1:8001/extract", {
    text: command
  });
  console.log('Entity', res.data);
  return res.data; 
};

const gemeniResponse = async (command,assistantName,userName) => {
    try {
      const apiURL = process.env.GEMINI_API_URL;

      const intentResult = await identifyIntent(command);
      console.log(intentResult);

      const now = new Date();

      // Time
      if (intentResult.intent === "get-time") {
        const time = now.toLocaleTimeString();
        return {
          type: intentResult.intent,
          userInput: command,
          response: `Current time is ${time}`,
        };
      }

      // Day
      if (intentResult.intent === "get-day") {
        const day = now.toLocaleDateString("en-US", { weekday: "long" });
        return {
          type: intentResult.intent,
          userInput: command,
          response: `Current time is ${day}`,
        };
      }

      // Date
      if (intentResult.intent === "get-date") {
        const date = now.toLocaleDateString();
        return {
          type: intentResult.intent,
          userInput: command,
          response: `Today's date is ${date}`,
        };
      }

      // for getMonth
      if (intentResult.intent === "get-month") {
        const month = now.toLocaleString("default", { month: "long" });
        return {
          type: intentResult.intent,
          userInput: command,
          response: `Current month is ${month}`,
        };
      }

      // For Youtube
      if (
        intentResult.intent === "youtube-search" ||
        intentResult.intent === "youtube-play"
      ) {
        const contextAwareness = await context(command);
        return {
          type: intentResult.intent,
          userInput: contextAwareness.extracted_entity,
          response: `Playing ${contextAwareness.extracted_entity} on youtube`,
        };
      }

      // Google
      if (intentResult.intent === "google-search") {
        const contextAwareness = await context(command);
        return {
          type: intentResult.intent,
          userInput: contextAwareness.extracted_entity,
          response: `Searching for ${contextAwareness.extracted_entity} on Google`,
        };
      }
      // INSTAGRAM
      if (intentResult.intent === "instagram-open") {
        return {
          type: intentResult.intent,
          userInput: command,
          response: "Opening Instagram",
        };
      }

      // FACEBOOK
      if (intentResult.intent === "facebook-open") {
        return {
          type: intentResult.intent,
          userInput: command,
          response: "Opening Facebook",
        };
      }

      // CALCULATOR
      if (intentResult.intent === "calculator-open") {
        return {
          type: intentResult.intent,
          userInput: command,
          response: "Opening Calculator",
        };
      }







      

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
        },
      );

      return result.data;
    } catch (error) {
        console.log(error);
    }
}

export default gemeniResponse;