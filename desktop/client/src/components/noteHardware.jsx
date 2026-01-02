import React from "react";
import PropTypes from "prop-types";
import { assets } from "../assets/assets";

/**
 * @typedef {object} NoteHardwareProps
 * @property {Function} setIsInfoClick - Function to toggle info modal visibility
 */

/**
 * @param {NoteHardwareProps} props - Component props
 * @returns {React.JSX.Element} The NoteHardware component
 */
const NoteHardware = ({ setIsInfoClick = () => {} }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-[70%] h-[80%] p-12 bg-white rounded-lg shadow-lg overflow-y-auto">
        <div className="flex justify-end">
          <img
            src={assets.cancel_icon}
            className="w-6 h-6 cursor-pointer"
            alt="Close"
            onClick={() => setIsInfoClick(false)}
          />
        </div>

        <h1 className="text-xl font-bold mb-4 text-center">
          Hardware Setup Guide
        </h1>

        <span className="mb-2 text-sm text-red-500">
          * Make sure you have NVIDIA GPU installed on your computer
        </span>

        <h2 className="text-lg font-semibold mb-2">
          1. Install CUDA and CUDNN
        </h2>
        <p className="text-sm mb-3">
          To enable GPU acceleration, please download and install CUDA version{" "}
          <b>12.1</b> and CUDNN version <b>9.6</b>. You can access them via the
          links below :
        </p>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium w-36">CUDA Download :</span>
            <a
              onClick={() => {
                // @ts-ignore
                window.electronAPI?.openExternalLink(
                  "https://developer.nvidia.com/cuda-12-1-0-download-archive?target_os=Windows&target_arch=x86_64&target_version=11",
                );
              }}
              className="text-sm text-blue-500 hover:underline cursor-pointer"
            >
              Click Here
            </a>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium w-36">CUDNN Download :</span>
            <a
              onClick={() => {
                // @ts-ignore
                window.electronAPI?.openExternalLink(
                  "https://developer.nvidia.com/cudnn-9-6-0-download-archive?target_os=Windows&target_arch=x86_64&target_version=10&target_type=exe_local",
                );
              }}
              className="text-sm text-blue-500 hover:underline cursor-pointer"
            >
              Click Here
            </a>
          </div>
        </div>

        <h2 className="text-lg font-semibold mt-6 mb-2">
          2. Add CUDA and CUDNN to Environment Variables
        </h2>
        <p className="text-sm mb-2">
          After installation, follow these steps to add CUDA and CUDNN to your
          system path:
        </p>

        <ol className="text-sm list-decimal list-inside space-y-2">
          <li>
            Locate the installation folder (usually{" "}
            <code>C:\\Program Files\\NVIDIA GPU Computing Toolkit</code>).
          </li>
          <li>
            Open <b>Control Panel</b> &gt; <b>System</b> &gt;{" "}
            <b>Advanced System Settings</b>.
          </li>
          <li>
            Go to the <b>Advanced</b> tab and click <b>Environment Variables</b>
            .
          </li>
          <li>
            Under <b>System Variables</b>, find <b>Path</b> and click{" "}
            <b>Edit</b>.
          </li>
          <li>
            Click <b>New</b> and add the following paths:
            <ul className="ml-6 list-disc">
              <li>
                <code>
                  C:\\Program Files\\NVIDIA GPU Computing
                  Toolkit\\CUDA\\v12.1\\bin
                </code>
              </li>
              <li>
                <code>
                  C:\\Program Files\\NVIDIA GPU Computing
                  Toolkit\\CUDA\\v12.1\\lib
                </code>
              </li>
              <li>
                <code>
                  C:\\Program Files\\NVIDIA GPU Computing
                  Toolkit\\CUDNN\\v9.6\\bin
                </code>
              </li>
              <li>
                <code>
                  C:\\Program Files\\NVIDIA GPU Computing
                  Toolkit\\CUDNN\\v9.6\\lib
                </code>
              </li>
            </ul>
          </li>
          <li>
            Click <b>OK</b> to save and close all windows.
          </li>
          <li>Restart your computer for the changes to take effect.</li>
          <li>
            To verify, open <b>Command Prompt</b> and run:
            <pre className="bg-gray-200 p-2 rounded-md mt-2">
              <code>nvcc --version</code>
            </pre>
            <p className="mt-2">
              If CUDA is installed correctly, it will display the version
              information.
            </p>
          </li>
        </ol>
      </div>
    </div>
  );
};

NoteHardware.propTypes = {
  setIsInfoClick: PropTypes.func,
};

export default NoteHardware;
