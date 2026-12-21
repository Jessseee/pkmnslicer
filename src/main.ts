import { mount } from "svelte";
import App from "./App.svelte";

const target = document.querySelector<HTMLElement>("#app")!;
target.replaceChildren();
mount(App, { target });
