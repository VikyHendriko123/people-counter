import React, { useContext, useState } from "react";
import { AppContent } from "../context/appContext";
import Loading from "./loading";
import { toast } from "react-toastify";
import PropTypes from "prop-types";
import axios from "axios";
import { assets } from "../assets/assets";

/**
 * @typedef {object} UpdateUserProps
 * @property {string} [email] - User email
 * @property {string} [username] - User username
 * @property {string} [location] - User location
 * @property {Function} [setIsUpdateClick] - Function to toggle update modal visibility
 */

/**
 * @typedef {object} UserData
 * @property {string} email - User email
 * @property {string} username - User username
 * @property {string} location - User location
 */

/**
 * @param {UpdateUserProps} props - Component props
 * @returns {React.JSX.Element} The UpdateUser component
 */
const UpdateUser = ({
  email = "",
  username = "",
  location = "",
  setIsUpdateClick = () => {},
}) => {
  axios.defaults.withCredentials = true;

  const { backendUrl, getUserData } = useContext(AppContent);
  /** @type {[UserData, React.Dispatch<React.SetStateAction<UserData>>]} */
  const [userData, setUserData] = useState({
    email: email,
    username: username,
    location: location,
  });
  const [isLoading, setIsLoading] = useState(false);

  /**
   * @param {React.FormEvent<HTMLFormElement>} e - Form event
   * @returns {Promise<void>}
   */
  const onUpdateHandler = async (e) => {
    e.preventDefault();

    if (!userData.email || !userData.username || !userData.location) {
      toast.error("Missing required fields");
      return;
    }

    setIsLoading(true);

    try {
      const { data } = await axios.patch(
        backendUrl + "/api/user/update-user",
        userData,
      );
      if (data.success) {
        toast.success(data.message);
        await getUserData();
        setIsUpdateClick(false);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      const axiosError =
        /** @type {import('axios').AxiosError<{message: string}>} */ (error);
      toast.error(
        axiosError?.response?.data?.message || "Something went wrong.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * @returns {void}
   */
  const handleClose = () => {
    setIsUpdateClick(false);
  };

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   * @returns {void}
   */
  const handleEmailChange = (e) => {
    setUserData({ ...userData, email: e.target.value });
  };

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   * @returns {void}
   */
  const handleUsernameChange = (e) => {
    setUserData({ ...userData, username: e.target.value });
  };

  /**
   * @param {React.ChangeEvent<HTMLInputElement>} e - Input change event
   * @returns {void}
   */
  const handleLocationChange = (e) => {
    setUserData({ ...userData, location: e.target.value });
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
      <div className="p-6 bg-white rounded-lg shadow-lg w-[34%]">
        <img
          src={assets.cancel_icon}
          className="w-5 h-5 cursor-pointer justify-self-end hover:opacity-50"
          alt="Close modal"
          onClick={handleClose}
        />
        <h2 className="mb-1 text-lg font-bold text-black justify-self-center">
          Edit User&apos;s Data
        </h2>

        <form onSubmit={onUpdateHandler}>
          <label
            htmlFor="email"
            className="block mb-1 text-sm font-bold text-black"
          >
            Email
          </label>
          <input
            type="email"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="johndoe@gmail.com"
            onChange={handleEmailChange}
            value={userData.email ?? ""}
            name="email"
            id="email"
          />

          <label
            htmlFor="username"
            className="block mb-1 text-sm font-bold text-black"
          >
            Username
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="John Doe"
            onChange={handleUsernameChange}
            value={userData.username ?? ""}
            name="username"
            id="username"
          />

          <label
            htmlFor="location"
            className="block mb-1 text-sm font-bold text-black"
          >
            Location
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 mb-2 text-sm text-black border-2 border-gray-300 rounded outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-300"
            placeholder="******"
            onChange={handleLocationChange}
            value={userData.location ?? ""}
            name="location"
            id="location"
          />

          <button
            type="submit"
            className="flex items-center justify-center w-2/6 px-4 py-2 mx-auto mt-8 text-sm font-semibold text-white bg-blue-500 rounded hover:bg-blue-600"
          >
            Update
          </button>
        </form>
      </div>

      {isLoading && <Loading />}
    </div>
  );
};

UpdateUser.propTypes = {
  email: PropTypes.string,
  username: PropTypes.string,
  location: PropTypes.string,
  setIsUpdateClick: PropTypes.func,
};

export default UpdateUser;
