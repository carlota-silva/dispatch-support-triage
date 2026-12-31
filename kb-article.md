# The bottom of my shipping label is cut off

Use these steps if a label looks complete on screen but the barcode or its last line disappears when you print on a 4 × 6 inch roll.

**Keep the existing label.** You can print it again without buying another one.

1. Open the shipment and download its existing label. Check that the entire barcode appears in the PDF. If the PDF is already cut off, skip to **Contact support**.
2. Open the print window and choose your label printer. Check the paper size in both the print window and the printer preferences. Set both to **4 × 6 inches (101.6 × 152.4 mm)** if that matches your roll.
3. For a 4 × 6 PDF, choose **Actual size** or **100%**. Turn off browser headers and footers if shown. Check the preview before printing one copy.
4. Check for clear space around the barcode. Scan the test print if you have a scanner. If it’s still clipped, hold the parcel and contact support.

If the original file is A4, use an A4 printer with matching paper or request a 4 × 6 version of the existing label. Shrinking a full A4 page can make the barcode hard to read.

## Contact support

Send the shipment reference, printer model, paper size and whether the downloaded PDF looks complete. If you include a screenshot, cover the address, tracking number and barcode.

---

## For engineers · Internal only

**T-1059** · Zebra ZD421 · `req_1059_dispatch`

The merchant reports that A4 works. The renderer logged `label.render media=4x6 content_height_mm=159`. A six-inch page is 152.4 mm tall. The reported content exceeds that height by 6.6 mm. Check the PDF page bounds and actual barcode position before assigning the cause.

Reproduce with a synthetic address and one saved label. Compare the PDF crop box, print preview and physical output at 100%. If the PDF clips the barcode, route to Shipping with the trace and page dimensions. If only the print clips, record the driver’s media setting and compare with a known-good printer.

**Prevention** Add a render check that verifies the barcode and its clear margins fit within the printable area on both formats.
