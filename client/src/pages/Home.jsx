import { useState, useEffect } from "react";
import { checkHealth } from "../services/api";

function Home() {
  const [status, setStatus] = useState("Checking backend...");

  useEffect(() => {
  checkHealth()
    .then(() => setStatus("Connected"))
    .catch(() => setStatus("Backend not reachable"));
}, []);

  return (
    <div>
      <h1>DevCollab</h1>
      <p>Developer collaboration and project management platform.</p>
      <p>Backend status: {status}</p>
    </div>
  );
}

export default Home;