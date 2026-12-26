import { createBrowserRouter } from "react-router";
import { Terminal } from "@/components/Terminal";
import { NotFound } from "@/components/404";

const router = createBrowserRouter([
  {
    path: "/",
    Component: Terminal,
  },
  {
    path: "*",
    Component: NotFound,
  }
]);

export {router};
