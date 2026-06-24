const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { processHierarchy } = require("./utils/hierarchy");

const app = express();

app.use(cors());
app.use(express.json());

app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({
        error: "data must be an array"
      });
    }

    const result = processHierarchy(data);

    res.json({
      user_id: process.env.USER_ID,
      email_id: process.env.EMAIL_ID,
      college_roll_number: process.env.COLLEGE_ROLL_NUMBER,
      ...result
    });
  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});

app.get("/", (req, res) => {
  res.send("BFHL API Running");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});