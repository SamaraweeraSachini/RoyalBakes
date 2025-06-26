const express = require("express");
const router = express.Router();

router.post("/", (req, res) => {
  // handle PayHere POST here
  console.log("Payment Notification:", req.body);
  res.status(200).send("Received");
});

module.exports = router;
