const WHATSAPP_NUMBER = "917799770357";

function buildWhatsAppUrl(name, department, message) {
  const text = [
    "Hello G. Gangadhar,",
    `Name: ${name}`,
    `Department: ${department}`,
    `Enquiry: ${message}`,
  ].join("\n");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

module.exports = function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const department =
    typeof body.department === "string" && body.department.trim()
      ? body.department.trim()
      : "General Enquiry";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !message) {
    res.status(400).json({ error: "Both 'name' and 'message' are required." });
    return;
  }

  const enquiry = {
    id: `enq_${Date.now()}`,
    name,
    department,
    message,
    createdAt: new Date().toISOString(),
  };

  res.status(201).json({
    success: true,
    enquiry,
    whatsappUrl: buildWhatsAppUrl(name, department, message),
  });
};
