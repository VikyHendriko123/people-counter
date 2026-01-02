import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";

import { assets } from "@/assets/assets";
import { AppContent } from "@/context/appContext";
import Loading from "@/components/loading";

const Register = () => {
  const navigate = useNavigate();

  const { backendUrl } = useContext(AppContent);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  useEffect(() => {
    if (!password) {
      setPasswordError("");
    } else if (password.length < 8) {
      setPasswordError("Password must contain at least 8 characters");
    } else if (!/[A-Z]/.test(password)) {
      setPasswordError("Password must contain at least 1 uppercase letter");
    } else if (!/\d/.test(password)) {
      setPasswordError("Password must contain at least 1 number");
    } else {
      setPasswordError("");
    }
  }, [password]);

  useEffect(() => {
    if (confirmPassword !== password && confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
    } else {
      setConfirmPasswordError("");
    }
  }, [confirmPassword, password]);

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  /**
   * @param {React.FormEvent<HTMLFormElement>} e - Form event
   */
  const onSubmitHandler = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Invalid email format");
      return;
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      toast.error(
        "Password must be at least 8 characters long, contain at least one uppercase letter and one number.",
      );
      return;
    }

    if (confirmPassword && confirmPassword !== password) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      axios.defaults.withCredentials = true;
      const { data } = await axios.post(backendUrl + "/api/auth/register", {
        username,
        email,
        location,
        password,
      });

      if (data.success) {
        toast.success(data.message);
        navigate("/login");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center w-screen h-screen">
      <div className="w-full max-w-md">
        <h1 className="mb-2 text-3xl font-bold text-left">Register</h1>
        <h2 className="mb-4 text-base text-left">
          Fill in the form below to create an account
        </h2>

        <form onSubmit={onSubmitHandler}>
          <label className="block mb-1 text-sm font-bold text-slate-700">
            Username
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="John Doe"
            onChange={(e) => setUsername(e.target.value)}
            required
            value={username}
            name="username"
            id="username"
          />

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

          <label className="block mb-1 text-sm font-bold text-black">
            Location
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="Your Location"
            onChange={(e) => setLocation(e.target.value)}
            required
            value={location}
            name="location"
            id="location"
          />

          <label className="block mb-1 text-sm font-bold text-black">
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

          {passwordError && (
            <p className="mb-1 text-sm text-red-500 ">{passwordError}</p>
          )}

          <label className="block mb-1 text-sm font-bold text-black">
            Confirm Password
          </label>
          <div className="relative mb-2">
            <input
              type={showPassword ? "text" : "password"}
              className="w-full px-3 py-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
              placeholder="*********"
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              value={confirmPassword}
            />
            <img
              src={showPassword ? assets.eyeopen_icon : assets.eyeclose_icon}
              alt="Toggle Password"
              className="absolute w-5 h-5 transform -translate-y-1/2 cursor-pointer right-3 top-1/2"
              onClick={togglePasswordVisibility}
            />
          </div>

          {confirmPasswordError && (
            <p className="mb-1 text-sm text-red-500 ">{confirmPasswordError}</p>
          )}

          <button
            type="submit"
            className="w-full px-4 py-2 mt-3 text-white bg-blue-500 rounded-lg hover:bg-blue-600"
            disabled={isLoading}
          >
            {isLoading ? "Registering..." : "Register"}
          </button>
        </form>

        <p className="mt-3 text-sm text-center">
          Already have an account? {""}
          <Link to="/login" className="font-bold text-blue-600">
            Login
          </Link>
        </p>
      </div>

      {isLoading && <Loading />}
    </div>
  );
};

export default Register;
