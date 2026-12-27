// Startpunkt der App
import { mount } from 'svelte';
import './stile.css';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app') });
