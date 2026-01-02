import axios from "axios";
import React, { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { assets } from "@/assets/assets";
import { AppContent } from "@/context/appContext";
import Loading from "@/components/loading";

const Login = () => {
  const navigate = useNavigate();

  const { backendUrl, setIsLoggedin, getUserData, fingerprint } =
    useContext(AppContent);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  /**
   * @param {React.FormEvent<HTMLFormElement>} e - Form event
   */
  const onSubmitHandler = async (e) => {
    try {
      setIsLoading(true);
      e.preventDefault();

      axios.defaults.withCredentials = true;
      const { data } = await axios.post(backendUrl + "/api/auth/login", {
        email,
        password,
      });

      if (data.success) {
        const { data: otpData } = await axios.post(
          backendUrl + "/api/auth/send-verify-otp",
          { deviceFingerprint: fingerprint },
          {
            headers: {
              "Content-Type": "application/json",
            },
          },
        );

        if (otpData.success && !otpData.isVerified) {
          toast.success(otpData.message);
          navigate("/verify-email");
        } else if (otpData.success && otpData.isVerified) {
          setIsLoggedin(true);
          getUserData();
          toast.success(otpData.message);
          navigate("/home");
        } else {
          toast.error(otpData.message);
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center w-screen h-screen">
      <div className="w-full max-w-md">
        <h1 className="mb-2 text-3xl font-bold text-left">Login</h1>
        <h2 className="mb-6 text-base text-left">
          Fill the form below to login to your account
        </h2>

        <form onSubmit={onSubmitHandler}>
          <label className="block mb-1 text-sm font-bold text-black">
            Email
          </label>
          <input
            type="email"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="johndoe@gmail.com"
            onChange={(e) => setEmail(e.target.value)}
            required
            value={email}
            name="email"
            id="email"
          />

          <label className="block mb-1 text-sm font-bold text-slate-700">
            Password
          </label>
          <div className="relative mb-2">
            <input
              type={showPassword ? "text" : "password"}
              className="w-full px-3 py-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              placeholder="*********"
              onChange={(e) => setPassword(e.target.value)}
              required
              value={password}
            />
            <img
              src={showPassword ? assets.eyeopen_icon : assets.eyeclose_icon}
              alt="Toggle Password"
              className="absolute w-5 h-5 transform -translate-y-1/2 cursor-pointer right-3 top-1/2"
              onClick={togglePasswordVisibility}
            />
          </div>

          <div className="flex justify-end">
            <p
              onClick={() => navigate("/forgot-password")}
              className="inline-block mt-2 text-sm text-indigo-500 cursor-pointer"
            >
              Forgot Password?
            </p>
          </div>

          <button
            type="submit"
            className="w-full px-4 py-2 mt-6 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-5 text-sm text-center">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-bold text-blue-600">
            Register
          </Link>
        </p>
      </div>

      {isLoading && <Loading />}
    </div>
  );
};

export default Login;
