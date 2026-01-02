import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";

/**
 * @typedef {object} ShowTimeProps
 * @property {string} [className] - CSS class name for styling
 */

/**
 * @param {ShowTimeProps} props - Component props
 * @returns {React.JSX.Element} The ShowTime component
 */
const ShowTime = ({ className = "" }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return <span className={className}>{time.toLocaleTimeString()}</span>;
};

ShowTime.propTypes = {
  /** CSS class name for styling */
  className: PropTypes.string,
};

export default ShowTime;
