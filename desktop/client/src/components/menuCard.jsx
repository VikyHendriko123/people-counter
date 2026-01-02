import React from "react";
import PropTypes from "prop-types";

/**
 * @typedef {object} MenuCardProps
 * @property {React.MouseEventHandler} onClick - Click handler function
 * @property {string} icon - Icon source URL
 * @property {string} label - Label text for the card
 * @property {string} bgColor - Background color class
 * @property {string} hoverColor - Hover color class
 */

/**
 * @param {MenuCardProps} props - Props for the MenuCard component
 * @returns {React.JSX.Element} The MenuCard component
 */
const MenuCard = ({
  onClick = () => {},
  icon = "",
  label = "",
  bgColor = "",
  hoverColor = "",
}) => (
  <div
    onClick={onClick}
    className={`flex flex-col items-center justify-center h-28 rounded-xl cursor-pointer ${bgColor} ${hoverColor} transition-all shadow-md hover:scale-105`}
  >
    <img src={icon} className="w-8 h-8 mb-2" alt={label} />
    <p className="text-sm font-medium text-white">{label}</p>
  </div>
);

MenuCard.propTypes = {
  onClick: PropTypes.func,
  icon: PropTypes.string,
  label: PropTypes.string,
  bgColor: PropTypes.string,
  hoverColor: PropTypes.string,
};

export default MenuCard;
