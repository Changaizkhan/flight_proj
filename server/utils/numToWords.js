function numberToWords(num) {
  if (num === 0) return "Zero";
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen"
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety"
  ];
  const scales = ["", "Thousand", "Million", "Billion"];
  function convertChunk(n) {
    let str = "";
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + " ";
      n %= 10;
    }
    if (n > 0) {
      str += ones[n] + " ";
    }
    return str.trim();
  }
  let result = "";
  let scaleIndex = 0;
  const parts = num.toString().split(".");
  const dollars = parseInt(parts[0], 10);
  const cents = parts[1] ? parseInt(parts[1].substring(0, 2).padEnd(2, "0"), 10) : 0;
  if (isNaN(dollars)) return "Zero";
  let remainingDollars = dollars;
  while (remainingDollars > 0) {
    const chunk = remainingDollars % 1e3;
    if (chunk > 0) {
      const chunkStr = convertChunk(chunk);
      const scale = scales[scaleIndex];
      result = chunkStr + (scale ? " " + scale : "") + " " + result;
    }
    remainingDollars = Math.floor(remainingDollars / 1e3);
    scaleIndex++;
  }
  result = result.trim();
  if (cents > 0) {
    const centsStr = convertChunk(cents);
    return `${result || "Zero"} Dollars and ${centsStr} Cents`;
  }
  return result ? `${result} Dollars` : "Zero Dollars";
}
export {
  numberToWords
};
