import React from "react";
import PropTypes from "prop-types";
import { assets } from "../assets/assets";

/**
 * @typedef {object} NoteLineProps
 * @property {Function} setIsInfoClick - Function to toggle info click state
 */

/**
 * @param {NoteLineProps} props - Component props
 * @returns {React.JSX.Element} The NoteLine component
 */
const NoteLine = ({ setIsInfoClick = () => {} }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative w-1/2 h-[80%]">
        <img
          src={assets.line_example}
          alt="Expanded"
          className="w-full h-full"
        />
        <button
          className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-lg"
          onClick={() => setIsInfoClick(false)}
        >
          ❌
        </button>
      </div>
    </div>
  );
};

NoteLine.propTypes = {
  setIsInfoClick: PropTypes.func,
};

export default NoteLine;
