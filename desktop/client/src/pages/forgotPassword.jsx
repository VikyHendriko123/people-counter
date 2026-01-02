import axios from "axios";
import { useContext, useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { assets } from "@/assets/assets";
import { AppContent } from "@/context/appContext";
import Loading from "@/components/loading";

const ForgotPassword = () => {
  const { backendUrl } = useContext(AppContent);

  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [isOtpSubmited, setIsOtpSubmited] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const inputRefs = useRef([]);

  const handleInput = (e, index) => {
    if (e.target.value.length > 0 && index < inputRefs.current.length - 1) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (e.target.value === "") {
        if (index > 0) {
          inputRefs.current[index - 1].value = "";
          inputRefs.current[index - 1].focus();
        }
      } else {
        e.target.value = "";
      }
      e.preventDefault();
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

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData("text");
    const pasteArray = paste.split("");
    pasteArray.forEach((char, index) => {
      if (inputRefs.current[index]) {
        inputRefs.current[index].value = char;
      }
    });
  };

  const onSubmitEmail = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data } = await axios.post(
        backendUrl + "/api/auth/send-reset-otp",
        { email },
      );
      data.success ? toast.success(data.message) : toast.error(data.message);
      data.success && setIsEmailSent(true);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitOtp = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const otpArray = inputRefs.current.map((e) => e.value);
    const otpCode = otpArray.join("");

    try {
      const { data } = await axios.post(
        backendUrl + "/api/auth/verify-reset-otp",
        { email, otp: otpCode },
      );

      if (data.success) {
        toast.success(data.message);
        setIsOtpVerified(true);
      } else {
        toast.error(data.message);
        setIsOtpSubmited(false);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!newPassword) {
      setPasswordError("");
    } else if (newPassword.length < 8) {
      setPasswordError("Password must contain at least 8 characters");
    } else if (!/[A-Z]/.test(newPassword)) {
      setPasswordError("Password must contain at least 1 uppercase letter");
    } else if (!/\d/.test(newPassword)) {
      setPasswordError("Password must contain at least 1 number");
    } else {
      setPasswordError("");
    }
  }, [newPassword]);

  const onSubmitNewPassword = async (e) => {
    e.preventDefault();

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      toast.error(
        "Password must be at least 8 characters long, contain at least one uppercase letter and one number.",
      );
      return;
    }

    setIsLoading(true);

    try {
      const { data } = await axios.post(
        backendUrl + "/api/auth/reset-password",
        { email, newPassword },
      );
      if (data.success) {
        toast.success(data.message);
        navigate("/login");
      } else {
        toast.error(data.message);
        setIsOtpSubmited(false);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center w-screen h-screen">
      <div
        className="absolute flex items-center gap-2 cursor-pointer left-5 sm:left-20 top-5"
        onClick={() => navigate(-1)}
      >
        <img src={assets.arrowleft_icon} alt="" className="w-4 h-4" />
        <p className="text-sm font-medium">Back</p>
      </div>

      {!isEmailSent && !isOtpSubmited && (
        <form onSubmit={onSubmitEmail} className="w-full max-w-md">
          <h1 className="mb-2 text-2xl font-semibold text-left text-black">
            Reset Password
          </h1>
          <p className="mb-6 text-left text-black">
            Enter your registered email address
          </p>

          <label className="block mb-1 text-sm font-bold text-black">
            Email
          </label>
          <input
            type="email"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="John Doe"
            onChange={(e) => setEmail(e.target.value)}
            required
            value={email}
            name="email"
            id="email"
          />

          <button
            type="submit"
            className="w-full px-4 py-2 mt-6 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
          >
            Submit
          </button>
        </form>
      )}

      {isEmailSent && !isOtpVerified && (
        <form onSubmit={onSubmitOtp} className="w-full max-w-md">
          <h1 className="mb-2 text-2xl font-semibold text-left text-black">
            Reset Password OTP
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
                  ref={(e) => (inputRefs.current[index] = e)}
                  onInput={(e) => handleInput(e, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  onKeyUp={(e) => {
                    if (!/[0-9]/.test(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onFocus={() => handleFocus()}
                />
              ))}
          </div>

          <button
            type="submit"
            className="w-full px-4 py-2.5 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
          >
            Submit
          </button>
        </form>
      )}

      {isOtpVerified && (
        <form onSubmit={onSubmitNewPassword} className="w-full max-w-md">
          <h1 className="mb-2 text-2xl font-semibold text-left text-black">
            New Password
          </h1>
          <p className="mb-6 text-left text-black">
            Enter the new password below
          </p>

          <label className="block mb-1 text-sm font-bold text-black">
            Password
          </label>
          <div className="relative mb-1">
            <input
              type={showPassword ? "text" : "password"}
              className="w-full px-3 py-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              placeholder="*********"
              onChange={(e) => setNewPassword(e.target.value)}
              required
              value={newPassword}
            />
            <img
              src={showPassword ? assets.eyeopen_icon : assets.eyeclose_icon}
              alt="Toggle Password"
              className="absolute w-5 h-5 transform -translate-y-1/2 cursor-pointer right-3 top-1/2"
              onClick={() => setShowPassword(!showPassword)}
            />
          </div>

          {passwordError && (
            <p className="mb-1 text-sm text-red-500 ">{passwordError}</p>
          )}

          <button
            type="submit"
            className="w-full px-4 py-2 mt-6 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
          >
            Submit
          </button>
        </form>
      )}

      {isLoading && <Loading />}
    </div>
  );
};

export default ForgotPassword;
