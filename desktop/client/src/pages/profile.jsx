import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

import { assets } from "@/assets/assets";
import { AppContent } from "@/context/appContext";
import UpdateUser from "@/components/updateUser";

const Profile = () => {
  const navigate = useNavigate();
  const { userData } = useContext(AppContent);
  const [isUpdateClick, setIsUpdateClick] = useState(false);

  return (
    <div className="flex flex-col items-center justify-between w-full min-h-screen p-4">
      <div
        className="absolute flex items-center gap-2 cursor-pointer top-4 left-4"
        onClick={() => navigate(-1)}
      >
        <img src={assets.arrowleft_icon} alt="Back" className="w-4 h-4" />
        <p className="text-sm font-medium text-gray-600 hover:underline">
          Back
        </p>
      </div>

      <div className="flex justify-center w-full">
        <h1 className="text-2xl font-bold">User&apos;s Profile</h1>
      </div>

      <div className="flex flex-col justify-center w-3/5 px-4 mt-8">
        <div className="flex flex-row w-full mb-4 justify-between">
          <p className="mt-1 text-sm text-gray-500">
            This is some information about the user.
          </p>

          <img
            src={assets.edit_icon}
            onClick={() => setIsUpdateClick(true)}
            alt="Update User"
            className="w-5 h-5 cursor-pointer hover:opacity-50"
          />
        </div>

        <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
          <dl className="sm:divide-y sm:divide-gray-200">
            <div className="py-3 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Username</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {userData ? userData.username : "Guest"}
              </dd>
            </div>
            <div className="py-3 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">
                Email address
              </dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {userData ? userData.email : "example@gmail.com"}
              </dd>
            </div>
            <div className="py-3 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
              <dt className="text-sm font-medium text-gray-500">Location</dt>
              <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                {userData ? userData.location : "Jln. 123, Jakarta, Indonesia"}
              </dd>
            </div>
            <div className="py-3 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6"></div>
          </dl>
        </div>
      </div>

      <div className="flex flex-col items-center">
        <span className="mt-8 text-center text-sm text-gray-500 italic">
          Visitor Counter &copy; 2025
        </span>
        <span className="mt-1 text-xs text-gray-400 text-center">
          App version 1.0.0 — Build April 2025
        </span>
      </div>

      {isUpdateClick && (
        <UpdateUser
          email={userData.email}
          username={userData.username}
          location={userData.location}
          setIsUpdateClick={setIsUpdateClick}
        />
      )}
    </div>
  );
};

export default Profile;
