import {seedState} from "./seed-data.js";
const state=seedState();
console.log("Seed data is ready: "+state.categories.length+" categories, "+state.rooms.length+" rooms, "+state.guests.length+" guests, "+state.bookings.length+" bookings, "+state.payments.length+" payments.");
console.log("The adapter is in-memory; running this script does not write to persistent storage. The server seeds the same dataset at startup.");