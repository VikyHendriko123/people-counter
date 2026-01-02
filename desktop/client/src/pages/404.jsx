import { useNavigate, useRouteError } from "react-router-dom";

const PageNotFound = () => {
  const error = useRouteError();
  const navigate = useNavigate();

  return (
    <div
      id="error-page"
      className="flex flex-col items-center justify-center min-h-screen"
    >
      <h1 className="text-3xl font-bold">404! - Page Not Found</h1>
      <p className="my-5 text-xl">Sorry, an unexpected error has occurred.</p>
      <p className="text-lg">
        <i>
          {// @ts-ignore
          error.statusText || error.message}
        </i>
      </p>
      <button
        onClick={() => navigate("/")}
        className="text-white mt-5 bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center"
      >
        Back to Home
      </button>
    </div>
  );
};

export default PageNotFound;
