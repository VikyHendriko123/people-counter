import React, { useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { AppContent } from "@/context/appContext";
import { assets } from "@/assets/assets";
import Loading from "@/components/loading";

const VerifyEmail = () => {
  axios.defaults.withCredentials = true;

  const { backendUrl, setIsLoggedin, getUserData, fingerprint } =
    useContext(AppContent);
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   * @param {number} index - Index of the input field
   */
  const handleInput = (e, index) => {
    const value = e.target.value;
    if (!/^[0-9]$/.test(value) && value !== "") return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  /**
   * @param {React.KeyboardEvent<HTMLInputElement>} e - Key down event
   * @param {number} index - Index of the input field
   */
  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      const newOtp = [...otp];
      if (otp[index] === "") {
        if (index > 0) {
          inputRefs.current[index - 1]?.focus();
        }
      } else {
        newOtp[index] = "";
        setOtp(newOtp);
      }
    }
  };

  const handleFocus = () => {
    for (let i = 0; i < 6; i++) {
      if (!inputRefs.current[i] || inputRefs.current[i].value === "") {
        inputRefs.current[i].focus();
        return;
      }
    }
  };

  /**
   * @param {React.ClipboardEvent<HTMLDivElement>} e - Paste event
   */
  const handlePaste = (e) => {
    const paste = e.clipboardData.getData("text").slice(0, 6);
    const newOtp = Array(6).fill("");
    paste.split("").forEach((char, i) => {
      if (/^[0-9]$/.test(char)) {
        newOtp[i] = char;
      }
    });
    setOtp(newOtp);

    const nextIndex = paste.length < 6 ? paste.length : 5;
    inputRefs.current[nextIndex]?.focus();
  };

  /**
   * @param {React.FormEvent<HTMLFormElement>} e - Form event
   */
  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Please enter a valid OTP");
      return;
    }
    setIsLoading(true);

    try {
      const otpString = otp.join("");
      const { data } = await axios.post(
        backendUrl + "/api/auth/verify-account",
        { otp: otpString, deviceFingerprint: fingerprint },
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (data.success) {
        toast.success(data.message);
        setIsLoggedin(true);
        getUserData();
        navigate("/home");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleFocus();
  }, []);

  return (
    <div className="flex items-center justify-center w-screen min-h-screen">
      <div
        className="absolute flex items-center gap-2 cursor-pointer top-4 left-4"
        onClick={() => navigate(-1)}
      >
        <img src={assets.arrowleft_icon} alt="Back" className="w-4 h-4" />
        <p className="text-sm font-medium text-gray-600 hover:underline">
          Back
        </p>
      </div>

      <form onSubmit={onSubmitHandler} className="w-full max-w-md">
        <h1 className="mb-2 text-2xl font-semibold text-left text-black">
          Email Verify OTP
        </h1>
        <p className="mb-6 text-left text-black">
          Enter the 6-digit code sent to your email.
        </p>

        <div className="flex justify-between mb-8" onPaste={handlePaste}>
          {Array(6)
            .fill(0)
            .map((_, index) => (
              <input
                type="text"
                maxLength={1}
                key={index}
                required
                inputMode="numeric"
                pattern="[0-9]*"
                className="w-16 h-16 mr-1 text-xl text-center text-black bg-gray-50 border-2 border-black rounded-md outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
                ref={(el) => (inputRefs.current[index] = el)}
                value={otp[index]}
                onChange={(e) => handleInput(e, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onKeyUp={(e) => {
                  if (!/[0-9]/.test(e.key)) {
                    e.preventDefault();
                  }
                }}
              />
            ))}
        </div>

        <button
          type="submit"
          className="w-full px-4 py-2 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
        >
          Verify Email
        </button>
      </form>

      {isLoading && <Loading />}
    </div>
  );
};

export default VerifyEmail;
