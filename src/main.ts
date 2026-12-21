import { mount } from "svelte";
import App from "./App.svelte";
import "./style.css";

const target = document.querySelector<HTMLElement>("#app")!;
target.replaceChildren();
mount(App, { target });
