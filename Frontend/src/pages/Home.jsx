import React, { useContext, useEffect, useRef, useState } from "react";
import { userDataContext } from "../context/UserContext.jsx";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import aiImg from "../assets/ai.gif";
import userImg from "../assets/user.gif";
import { FiMenu, FiMic, FiMicOff, FiVolume2, FiVolumeX } from "react-icons/fi";
import { IoMdClose } from "react-icons/io";
import {
  FaRobot,
  FaUser,
  FaHistory,
  FaTrash,
  FaMicrophoneAlt,
} from "react-icons/fa";

export default function Home() {
  const { userData, serverUrl, setUserData, getGeminiResponse } =
    useContext(userDataContext);
  const navigate = useNavigate();

  // State management
  const [listening, setListening] = useState(false);
  const [userText, setUserText] = useState("");
  const [aiText, setAiText] = useState("");
  const [ham, setHam] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showHistory, setShowHistory] = useState(false);
  const [typingText, setTypingText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Refs for continuous listening
  const isSpeakingRef = useRef(false);
  const recognitionRef = useRef(null);
  const synth = window.speechSynthesis;
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const shouldContinueListening = useRef(true);
  const wakeWordRef = useRef(null);
  const lastCommandTimeRef = useRef(Date.now());

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [userText, aiText, typingText]);

  // Typing animation effect
  useEffect(() => {
    if (aiText && !isTyping) {
      setIsTyping(true);
      let i = 0;
      setTypingText("");
      const interval = setInterval(() => {
        if (i < aiText.length) {
          setTypingText((prev) => prev + aiText.charAt(i));
          i++;
        } else {
          clearInterval(interval);
          setIsTyping(false);
        }
      }, 30);
      return () => clearInterval(interval);
    }
  }, [aiText]);

  const handleLogout = async () => {
    shouldContinueListening.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    try {
      await axios.get(`${serverUrl}/api/auth/logout`, {
        withCredentials: true,
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("assistantData");
      setUserData(null);
      navigate("/signin");
    }
  };

  const clearHistory = async () => {
    if (window.confirm("Are you sure you want to clear all history?")) {
      if (userData && setUserData) {
        const updatedUserData = { ...userData, history: [] };
        setUserData(updatedUserData);
        localStorage.setItem("assistantData", JSON.stringify(updatedUserData));
      }
    }
  };

  // Continuous listening - always restart after any stop
  const startContinuousListening = () => {
    if (
      !shouldContinueListening.current ||
      isSpeakingRef.current ||
      isProcessing ||
      isMuted
    ) {
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.start();
        console.log("Continuous listening started");
      }
    } catch (error) {
      console.error("Error starting recognition:", error);
      // Try to restart after delay
      setTimeout(() => {
        if (
          shouldContinueListening.current &&
          !isSpeakingRef.current &&
          !isProcessing
        ) {
          startContinuousListening();
        }
      }, 1000);
    }
  };

  const stopRecognition = () => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } catch (error) {
      console.error("Error stopping recognition:", error);
    }
  };

  const speak = (text) => {
    if (isMuted || !text) return;

    // Cancel any ongoing speech
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.volume = volume;
    utterance.rate = 0.9;
    utterance.pitch = 1;

    // Get available voices
    const voices = synth.getVoices();
    const preferredVoice =
      voices.find(
        (v) =>
          v.lang === "en-US" &&
          (v.name.includes("Google") || v.name.includes("Natural")),
      ) || voices.find((v) => v.lang === "en-US");

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    isSpeakingRef.current = true;

    utterance.onend = () => {
      isSpeakingRef.current = false;
      // Restart listening immediately after speaking
      if (shouldContinueListening.current && !isMuted && !isProcessing) {
        setTimeout(() => {
          startContinuousListening();
        }, 500);
      }
    };

    utterance.onerror = () => {
      isSpeakingRef.current = false;
      if (shouldContinueListening.current && !isMuted && !isProcessing) {
        setTimeout(() => {
          startContinuousListening();
        }, 500);
      }
    };

    synth.speak(utterance);
  };

  const handleCommand = (data) => {
    const { type, userInput, response } = data;

    if (response) {
      speak(response);
    }

    const commands = {
      "google-search": () => {
        const query = encodeURIComponent(userInput);
        window.open(`https://www.google.com/search?q=${query}`, "_blank");
      },
      "calculator-open": () => {
        window.open(`https://www.google.com/search?q=calculator`, "_blank");
      },
      "instagram-open": () => {
        window.open(`https://www.instagram.com/`, "_blank");
      },
      "facebook-open": () => {
        window.open(`https://www.facebook.com/`, "_blank");
      },
      "weather-show": () => {
        window.open(`https://www.google.com/search?q=weather`, "_blank");
      },
      "youtube-search": () => {
        const query = encodeURIComponent(userInput);
        window.open(
          `https://www.youtube.com/results?search_query=${query}`,
          "_blank",
        );
      },
      "youtube-play": () => {
        const query = encodeURIComponent(userInput);
        window.open(
          `https://www.youtube.com/results?search_query=${query}`,
          "_blank",
        );
      },
      "time-show": () => {
        const now = new Date();
        const timeString = now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        });
        speak(`The current time is ${timeString}`);
      },
      "date-show": () => {
        const now = new Date();
        const dateString = now.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });
        speak(`Today is ${dateString}`);
      },
      "stop-listening": () => {
        speak("Okay, I'll stop listening. Say my name to wake me up.");
        shouldContinueListening.current = false;
        stopRecognition();
      },
      "start-listening": () => {
        speak("I'm listening now.");
        shouldContinueListening.current = true;
        startContinuousListening();
      },
    };

    if (commands[type]) {
      commands[type]();
    }
  };

  const handleManualInput = async (text) => {
    if (!text.trim() || isProcessing) return;

    stopRecognition();

    setIsProcessing(true);
    setUserText(text);

    // Add to history
    if (userData && setUserData) {
      const updatedHistory = [text, ...(userData.history || [])].slice(0, 50);
      const updatedUserData = { ...userData, history: updatedHistory };
      setUserData(updatedUserData);
      localStorage.setItem("assistantData", JSON.stringify(updatedUserData));
    }

    try {
      const data = await getGeminiResponse(text);
      handleCommand(data);
      setAiText(data.response);
    } catch (error) {
      console.error("Error getting response:", error);
      speak("Sorry, I encountered an error. Please try again.");
    } finally {
      setUserText("");
      setIsProcessing(false);
      // Restart continuous listening after manual input
      if (shouldContinueListening.current && !isMuted) {
        setTimeout(() => {
          startContinuousListening();
        }, 1000);
      }
    }
  };

  const getHistory = () => {
    if (userData && userData.history && Array.isArray(userData.history)) {
      return userData.history;
    }
    return [];
  };

  // Initialize continuous speech recognition
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error("Speech recognition not supported");
      return;
    }

    // Create recognition instance - use continuous mode for always listening
    const recognition = new SpeechRecognition();
    recognition.continuous = true; // CRITICAL: Set to true for continuous listening
    recognition.interimResults = true; // Show interim results for better responsiveness
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognitionRef.current = recognition;

    recognition.onstart = () => {
      console.log("Continuous listening started");
      setListening(true);
    };

    recognition.onend = () => {
      console.log("Recognition ended");
      setListening(false);

      // Automatically restart if we should continue listening
      if (
        shouldContinueListening.current &&
        !isSpeakingRef.current &&
        !isProcessing &&
        !isMuted
      ) {
        console.log("Restarting continuous listening...");
        setTimeout(() => {
          if (
            shouldContinueListening.current &&
            !isSpeakingRef.current &&
            !isProcessing &&
            !isMuted
          ) {
            try {
              recognition.start();
            } catch (error) {
              console.error("Error restarting:", error);
            }
          }
        }, 100);
      }
    };

    recognition.onerror = (event) => {
      console.warn("Recognition error:", event.error);

      // Don't treat 'no-speech' as error, just restart
      if (event.error === "no-speech") {
        if (shouldContinueListening.current && !isSpeakingRef.current) {
          setTimeout(() => {
            try {
              recognition.start();
            } catch (e) {}
          }, 100);
        }
        return;
      }

      // For other errors, try to restart after delay
      if (event.error !== "aborted" && shouldContinueListening.current) {
        setTimeout(() => {
          if (
            shouldContinueListening.current &&
            !isSpeakingRef.current &&
            !isProcessing
          ) {
            try {
              recognition.start();
            } catch (e) {}
          }
        }, 1000);
      }
    };

    recognition.onresult = async (e) => {
      // Get the latest transcript
      // const transcript = e.results[e.results.length - 1][0].transcript.trim();
      // console.log("Heard:", transcript);
      const result = e.results[e.resultIndex];

      if (!result.isFinal) {
        return; // Ignore partial speech
      }
      const transcript = result[0].transcript.trim();
      console.log("FINAL:", transcript);

      const assistantName =
        userData?.assistantName?.toLowerCase() || "assistant";
      const transcriptLower = transcript.toLowerCase();

      // Check for wake word or if recently interacted (within 10 seconds)
      const timeSinceLastCommand = Date.now() - lastCommandTimeRef.current;
      const isRecentlyActive = timeSinceLastCommand < 10000;

      const isCalled =
        transcriptLower.includes(assistantName) ||
        transcriptLower.includes("hey") ||
        transcriptLower.includes("okay") ||
        (isRecentlyActive && transcript.length > 3); // Continue conversation naturally

      if (isCalled) {
        // Clean transcript (remove wake word if present)
        let cleanTranscript = transcript;
        if (transcriptLower.includes(assistantName)) {
          cleanTranscript = transcript
            .replace(new RegExp(assistantName, "i"), "")
            .trim();
        }

        // Remove common wake words
        cleanTranscript = cleanTranscript
          .replace(/^(hey|okay|ok)\s+/i, "")
          .trim();

        if (cleanTranscript.length > 0) {
          // Update last command time
          lastCommandTimeRef.current = Date.now();

          // Stop recognition while processing
          try {
            recognition.stop();
          } catch (err) {}

          setUserText(cleanTranscript);

          // Add to history
          if (userData && setUserData) {
            const updatedHistory = [
              cleanTranscript,
              ...(userData.history || []),
            ].slice(0, 50);
            const updatedUserData = { ...userData, history: updatedHistory };
            setUserData(updatedUserData);
            localStorage.setItem(
              "assistantData",
              JSON.stringify(updatedUserData),
            );
          }

          setIsProcessing(true);

          try {
            const data = await getGeminiResponse(cleanTranscript);
            handleCommand(data);
            setAiText(data.response);
          } catch (error) {
            console.error("Error:", error);
            speak("Sorry, I encountered an error. Please try again.");
          } finally {
            setUserText("");
            setIsProcessing(false);
            // Recognition will restart automatically via onend
          }
        }
      }
    };

    // Start continuous listening
    shouldContinueListening.current = true;
    startContinuousListening();

    return () => {
      shouldContinueListening.current = false;
      if (recognition) {
        try {
          recognition.stop();
        } catch (e) {
          // Ignore
        }
      }
      synth.cancel();
    };
  }, []); // Empty dependency array - only run once

  // Handle mute changes
  useEffect(() => {
    if (isMuted) {
      shouldContinueListening.current = false;
      stopRecognition();
      synth.cancel();
    } else {
      shouldContinueListening.current = true;
      startContinuousListening();
    }
  }, [isMuted]);

  // Toggle listening manually
  const toggleListening = () => {
    if (listening) {
      shouldContinueListening.current = false;
      stopRecognition();
    } else {
      shouldContinueListening.current = true;
      startContinuousListening();
    }
  };

  return (
    <div className="w-full h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black flex overflow-hidden">
      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 relative">
        {/* Header Buttons - Desktop */}
        <div className="hidden lg:flex fixed top-4 right-4 gap-3 z-20">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="bg-white/10 backdrop-blur-lg text-white px-4 py-2 rounded-full flex items-center gap-2 hover:bg-white/20 transition-all duration-300"
          >
            <FaHistory /> History ({getHistory().length})
          </button>
          <button
            onClick={() => navigate("/customize")}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-full hover:from-purple-600 hover:to-pink-600 transition-all duration-300 shadow-lg"
          >
            Customize Assistant
          </button>
          <button
            onClick={handleLogout}
            className="bg-red-500/80 backdrop-blur-lg text-white px-4 py-2 rounded-full hover:bg-red-600 transition-all duration-300"
          >
            Log Out
          </button>
        </div>

        {/* Mobile Menu Button */}
        <FiMenu
          className="lg:hidden text-white fixed top-4 right-4 w-6 h-6 z-20 cursor-pointer"
          onClick={() => setHam(true)}
        />

        {/* Mobile Sidebar */}
        <div
          className={`fixed top-0 right-0 w-80 h-full bg-gradient-to-b from-gray-900 to-black backdrop-blur-xl z-50 p-6 transform transition-transform duration-300 ease-in-out ${
            ham ? "translate-x-0" : "translate-x-full"
          } lg:hidden`}
        >
          <IoMdClose
            onClick={() => setHam(false)}
            className="text-white absolute top-4 right-4 w-6 h-6 cursor-pointer"
          />

          <div className="mt-12 flex flex-col gap-4">
            <button
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-full font-semibold"
              onClick={() => {
                navigate("/customize");
                setHam(false);
              }}
            >
              Customize Assistant
            </button>
            <button
              className="bg-red-500/80 text-white py-3 rounded-full font-semibold"
              onClick={handleLogout}
            >
              Log Out
            </button>

            <div className="h-px bg-gray-700 my-2"></div>

            <h2 className="text-white font-bold text-lg flex items-center gap-2">
              <FaHistory /> History
            </h2>
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">
                Recent conversations
              </span>
              <button
                onClick={clearHistory}
                className="text-red-400 text-sm hover:text-red-300"
              >
                <FaTrash />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {getHistory().map((his, index) => (
                <div
                  key={index}
                  className="bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-colors cursor-pointer"
                  onClick={() => {
                    handleManualInput(his);
                    setHam(false);
                  }}
                >
                  <p className="text-gray-300 text-sm truncate">{his}</p>
                </div>
              ))}
              {getHistory().length === 0 && (
                <p className="text-gray-500 text-center py-4">No history yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Assistant Avatar */}
        <div className="relative group">
          <div className="w-64 h-64 rounded-full overflow-hidden shadow-2xl border-4 border-purple-500/50 group-hover:scale-105 transition-transform duration-300">
            <img
              src={userData?.assistantImage}
              alt={userData?.assistantName}
              className="w-full h-full object-cover"
            />
          </div>
          <div
            className={`absolute -bottom-2 -right-2 rounded-full p-2 ${
              listening ? "bg-green-500 animate-pulse" : "bg-gray-500"
            }`}
          >
            {listening ? (
              <FiMic className="text-white" />
            ) : (
              <FaRobot className="text-white" />
            )}
          </div>
        </div>

        {/* Assistant Name */}
        <h1 className="text-white text-2xl font-bold mt-6 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
          {userData?.assistantName}
        </h1>

        {/* Status Indicator */}
        <div className="flex items-center gap-2 mt-2">
          <div
            className={`w-2 h-2 rounded-full ${
              listening
                ? "bg-green-500 animate-pulse"
                : isSpeakingRef.current
                  ? "bg-blue-500"
                  : "bg-gray-500"
            }`}
          ></div>
          <span className="text-gray-400 text-sm">
            {listening
              ? "🎤 Always listening..."
              : isProcessing
                ? "⚙️ Processing..."
                : isSpeakingRef.current
                  ? "🔊 Speaking..."
                  : "⏸️ Paused - Click microphone to start"}
          </span>
        </div>

        {/* Chat Display Area */}
        <div className="w-full max-w-2xl mt-8 bg-black/30 backdrop-blur-lg rounded-2xl p-6 min-h-[200px] max-h-[300px] overflow-y-auto">
          {userText && (
            <div className="flex items-start gap-3 mb-4 animate-slideInRight">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                <FaUser className="text-white text-sm" />
              </div>
              <div className="flex-1 bg-blue-500/20 rounded-lg p-3">
                <p className="text-white">{userText}</p>
              </div>
            </div>
          )}

          {(aiText || typingText) && (
            <div className="flex items-start gap-3 animate-slideInLeft">
              <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center flex-shrink-0">
                <FaRobot className="text-white text-sm" />
              </div>
              <div className="flex-1 bg-purple-500/20 rounded-lg p-3">
                <p className="text-white whitespace-pre-wrap">
                  {isTyping ? typingText : aiText}
                  {isTyping && <span className="animate-blink">|</span>}
                </p>
              </div>
            </div>
          )}

          {!userText && !aiText && !typingText && (
            <div className="text-center text-gray-400 py-8">
              <FaMicrophoneAlt className="text-4xl mx-auto mb-2 opacity-50 animate-pulse" />
              <p className="text-lg">I'm always listening!</p>
              <p className="text-sm mt-2">
                Just say{" "}
                <span className="text-purple-400 font-bold">
                  "{userData?.assistantName}"
                </span>{" "}
                followed by your command
              </p>
              <p className="text-xs mt-1 text-gray-500">
                Example: "{userData?.assistantName}, what's the weather today?"
              </p>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Manual Input Area */}
        <div className="w-full max-w-2xl mt-4 flex gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Or type your message here..."
            className="flex-1 bg-white/10 backdrop-blur-lg rounded-full px-6 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            onKeyPress={(e) => {
              if (e.key === "Enter" && e.target.value) {
                handleManualInput(e.target.value);
                e.target.value = "";
              }
            }}
          />
          <button
            onClick={() => {
              if (inputRef.current && inputRef.current.value) {
                handleManualInput(inputRef.current.value);
                inputRef.current.value = "";
              }
            }}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-full hover:from-purple-600 hover:to-pink-600 transition-all duration-300"
          >
            Send
          </button>
        </div>

        {/* Audio Controls */}
        <div className="fixed bottom-4 left-4 flex gap-2 bg-black/50 backdrop-blur-lg rounded-full p-2">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? (
              <FiVolumeX className="text-white" />
            ) : (
              <FiVolume2 className="text-white" />
            )}
          </button>
          {!isMuted && (
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 accent-purple-500"
            />
          )}
          <button
            onClick={toggleListening}
            className={`p-2 rounded-full transition-colors ${
              listening
                ? "bg-red-500 hover:bg-red-600 animate-pulse"
                : "bg-purple-500 hover:bg-purple-600"
            }`}
            title={listening ? "Stop listening" : "Start continuous listening"}
          >
            <FiMic className="text-white" />
          </button>
        </div>
      </div>

      {/* History Sidebar - Desktop */}
      {showHistory && (
        <div className="hidden lg:block w-80 bg-black/50 backdrop-blur-lg border-l border-white/10 p-6 overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-white font-bold text-xl flex items-center gap-2">
              <FaHistory /> History ({getHistory().length})
            </h2>
            <button
              onClick={clearHistory}
              className="text-red-400 hover:text-red-300 transition-colors"
              title="Clear history"
            >
              <FaTrash />
            </button>
          </div>
          <div className="space-y-3">
            {getHistory().map((his, index) => (
              <div
                key={index}
                className="bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-all cursor-pointer group"
                onClick={() => handleManualInput(his)}
              >
                <p className="text-gray-300 text-sm group-hover:text-white transition-colors break-words">
                  {his}
                </p>
                <p className="text-gray-500 text-xs mt-1">
                  {new Date().toLocaleDateString()}
                </p>
              </div>
            ))}
            {getHistory().length === 0 && (
              <p className="text-gray-500 text-center py-8">
                No conversation history yetq
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
