import React from "react";
import { assets } from "../assets/assets";

/**
 * @returns {React.JSX.Element} The CloseButton component
 */
const CloseButton = () => {
  /**
   * @returns {void}
   */
  const handleClose = () => {
    // @ts-ignore
    window.electronAPI?.closeApp();
  };

  return (
    <div className="fixed top-5 right-5 z-40">
      <img
        src={assets.shutdown_icon}
        alt="Shutdown"
        className="w-8 h-8 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={handleClose}
      />
    </div>
  );
};

export default CloseButton;
