// utils/generateInvoice.js
const PDFDocument = require('pdfkit');

function generateInvoice(order, res) {
  const doc = new PDFDocument();

  // Set headers to indicate it's a downloadable PDF
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=Invoice_${order.orderId}.pdf`);

  // Pipe PDF stream directly to HTTP response
  doc.pipe(res);

  // Add content to the PDF
  doc.fontSize(18).text(`Invoice for Order #${order.orderId}`, { align: 'center' });

  doc.moveDown();
  doc.fontSize(12).text(`Customer Email: ${order.customerEmail || 'N/A'}`);
  doc.text(`Order Date: ${new Date(order.createdAt).toLocaleString()}`);
  doc.moveDown();
  doc.text(`Items:`);

  order.items.forEach(item => {
    doc.text(`- ${item.name} (Qty: ${item.quantity})`);
  });

  doc.moveDown();
  doc.text(`Total: Rs. ${order.total}`);
  doc.text(`Status: ${order.status}`);
  doc.end(); // Finalize the PDF and send it
}

module.exports = generateInvoice;
