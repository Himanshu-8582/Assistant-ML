import React, { useContext, useEffect, useRef, useState } from "react";
import { userDataContext } from "../context/UserContext.jsx";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import aiImg from "../assets/ai.gif";
import userImg from "../assets/user.gif";
import { FiMenu } from "react-icons/fi";
import { IoMdClose } from "react-icons/io";

export default function Home() {
  const { userData, serverUrl, setUserData, getGeminiResponse } =
    useContext(userDataContext);
  // console.log("Log of home page", userData);
  const navigate = useNavigate();
  const [listening, setListening] = useState(false);
  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [ham, setHam] = useState(false);
  const isSpeakingRef = useRef(false);
  const recognitionRef = useRef(null);
  const isRecognizingRef = useRef(false);
  const synth = window.speechSynthesis;

  const handleLogout = async () => {
    try {
      const result = await axios.get(`${serverUrl}/api/auth/logout`, {
        withCredentials: true,
      });
    } catch (error) {
      console.log("nahi hua");
      console.log(error);
    } finally {
      localStorage.removeItem("assistantData");
      setUserData(null);
      navigate("/signin");
    }
  };

  const startRecognition = () => {
    try {
      recognitionRef.current?.start();
      setListening(true);
    } catch (error) {
      if (!error.message.includes("start")) {
        console.error("Error starting recognition:", error);
      }
    }
  };

  const speak = (text) => {
    const utterence = new SpeechSynthesisUtterance(text);

    utterence.lang = "hi-IN";
    const voices = window.speechSynthesis.getVoices();
    const hindiVoice = voices.find((v) => v.lang === "hi-IN");
    if (hindiVoice) {
      utterence.voice = hindiVoice;
    }

    isSpeakingRef.current = true;
    utterence.onend = () => {
      isSpeakingRef.current = false;
      startRecognition();
    };
    synth.speak(utterence);
  };

  const handleCommand = (data) => {
    //For handling command like youtube search, google search etc.
    const { type, userInput, response } = data;
    speak(response);
    if (type === "google-search") {
      const query = encodeURIComponent(userInput);
      window.open(`https://www.google.com/search?q=${query}`, "_blank");
    }
    if (type === "calculator-open") {
      window.open(`https://www.google.com/search?q=calculator`, "_blank");
    }
    if (type === "instagram-open") {
      window.open(`https://www.instagram.com/`, "_blank");
    }
    if (type === "facebook-open") {
      window.open(`https://www.facebook.com/`, "_blank");
    }
    if (type === "weather-show") {
      window.open(`https://www.google.com/search?q=weather`, "_blank");
    }
    if (type === "youtube-search" || type === "youtube-play") {
      const query = encodeURIComponent(userInput);
      window.open(
        `https://www.youtube.com/results?search_query=${query}`,
        "_blank",
      );
    }
  };

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.lang = "en-US";

    recognitionRef.current = recognition;

    // optamizing recognition result handler
    const safeRecognition = () => {
      if (!isSpeakingRef.current && !isRecognizingRef.current) {
        try {
          recognition.start();
          // console.log("Recognition requested to start");
        } catch (error) {
          if (error.name !== "InvalidStateError") {
            console.error("Error starting recognition:", error);
          }
        }
      }
    };

    recognition.onStart = () => {
      // console.log("Recognition started");
      isRecognizingRef.current = true;
      setListening(true);
    };

    recognition.onend = () => {
      // console.log("Recognition ended");
      setAiText("");
      isRecognizingRef.current = false;
      setListening(false);

      if (!isSpeakingRef.current) {
        setTimeout(() => {
          safeRecognition();
        }, 1000);
      }
    };

    recognition.onerror = (event) => {
      console.warn("Recognition error:", event.error);
      isRecognizingRef.current = false;
      setListening(false);
      if (event.error === "aborted" || !isSpeakingRef.current) {
        setTimeout(() => {
          safeRecognition();
        }, 1000);
      }
    };

    const fallback = setInterval(() => {
      if (!isRecognizingRef.current && !isSpeakingRef.current) {
        safeRecognition();
      }
    }, 10000);

    recognition.onresult = async (e) => {
      // checking is our assistant is listening or not via browser
      const transcript = e.results[e.results.length - 1][0].transcript.trim();
      console.log("heared : ", transcript);
      console.log(userData.assistantName);
      if (
        transcript.toLowerCase().includes(userData.assistantName.toLowerCase())
      ) {
        setAiText("");
        setUserText(transcript);
        recognition.stop();
        isRecognizingRef.current = false;
        setListening(false);
        const data = await getGeminiResponse(transcript);

        handleCommand(data);
        // speak(data.response);
        setAiText(data.response);
        setUserText("");
      }
    };

    // recognition.start();
    safeRecognition();

    return () => {
      clearInterval(fallback);
      recognition.stop();
      setListening(false);
      isRecognizingRef.current = false;
    };
  }, []);

  return (
    <div className="w-full h-[100vh] bg-gradient-to-t from-black to-[#080862] flex justify-center items-center flex-col gap-[15px] overflow-hidden">
      <FiMenu
        className="lg:hidden text-white absolute top-[20px] right-[20px] w-[25px] h-[25px] "
        onClick={() => setHam(true)}
      />
      <div
        className={`absolute top-0 w-full lg:hidden items-start flex flex-col gap-[20px] h-full bg-[#00000053] backdrop-blur-lg p-[20px] ${ham ? "translate-x-0" : "translate-x-full"} transition-transform`}
      >
        <IoMdClose
          onClick={() => setHam(false)}
          className=" text-white absolute top-[20px] right-[20px] w-[25px] h-[25px] "
        />
        <button
          className="min-w-[150px] text-black font-semibold mt-[30px] text-[19px] h-[60px] bg-white rounded-full cursor-pointer"
          onClick={handleLogout}
        >
          Log Out
        </button>
        <button
          className="min-w-[150px] text-black font-semibold mt-[30px] text-[19px] h-[60px] bg-white rounded-full cursor-pointer px-[20px] py-[20px]"
          onClick={() => navigate("/customize")}
        >
          Customize your assistant
        </button>

        <div className="w-full h-[2px] bg-gray-400"></div>
        <h1 className="text-white font-semibold text-[19px]">History</h1>
        <div className="w-full h-[400px] gap-[20px] overflow-y-auto flex flex-col">
          {userData.history?.map((his) => (
            <span className="text-gray-200 text-[18px] truncate">{his}</span>
          ))}
        </div>
      </div>
      <button
        className="min-w-[150px] text-black font-semibold mt-[30px] text-[19px] h-[60px] bg-white absolute rounded-full top-[20px] 
        right-[20px] cursor-pointer hidden lg:block"
        onClick={handleLogout}
      >
        Log Out
      </button>
      <button
        className="min-w-[150px] text-black font-semibold mt-[30px] text-[19px] h-[60px] bg-white absolute rounded-full top-[100px] 
        right-[20px] cursor-pointer px-[20px] py-[20px] hidden lg:block"
        onClick={() => navigate("/customize")}
      >
        Customize your assistant
      </button>
      <div className="w-[300px] h-[400px] flex justify-center items-center overflow-hidden rounded-4xl">
        <img
          src={userData?.assistantImage}
          alt=""
          className="h-full object-cover"
        />
      </div>
      <h1 className="text-white  text-[18px] font-semibold">
        I'm {userData?.assistantName}
      </h1>
      {!aiText && <img src={userImg} alt="" className="w-[200px]" />}
      {aiText && <img src={aiImg} alt="" className="w-[200px]" />}
      <h1 className="text-white text-[18px] font-semibold text-wrap">
        {userText ? userText : aiText ? aiText : null}
      </h1>
    </div>
  );
}
