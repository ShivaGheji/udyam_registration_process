// src/scraper.ts
import puppeteer from "puppeteer";
import * as fs from "fs/promises";

interface FormField {
  name: string;
  type: string;
  label: string;
  validation?: {
    required?: boolean;
    pattern?: string;
    errorMessage?: string;
    maxlength?: number;
  };
  placeholder?: string;
  autocomplete?: string;
  options?: { value: string; label: string; disabled?: boolean }[];
  defaultChecked?: boolean;
  dynamic?: boolean;
  style?: Record<string, string>;
  uiHint?: string;
}

interface FormButton {
  label: string;
  action: string;
  class?: string;
  dynamic?: boolean;
}

interface FormStep {
  id: number;
  title: string;
  fields: FormField[];
  buttons: FormButton[];
  uiNotes: string;
}

interface FormSchema {
  steps: FormStep[];
}

async function scrapeUdyamForm() {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  try {
    // Navigate to Udyam portal
    await page.goto("https://udyamregistration.gov.in/UdyamRegistration.aspx", {
      waitUntil: "networkidle2",
      timeout: 30000,
    });

    console.log("Scraper running...");

    // Step 1: Aadhaar + OTP
    const step1Fields: FormField[] = await page.evaluate(() => {
      const fields: FormField[] = [];

      // Aadhaar Number
      const aadhaarInput = document.querySelector(
        "#ctl00_ContentPlaceHolder1_txtadharno"
      );
      const aadhaarLabel = document
        .querySelector('label[for="ownernamee"]')
        ?.textContent?.trim();
      const aadhaarError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RequiredFieldValidator3")
        ?.textContent?.trim();

      fields.push({
        name: "aadhaar",
        type: "text",
        label: aadhaarLabel || "Aadhaar Number / आधार संख्या",
        validation: {
          required: true,
          pattern: "^\\d{12}$",
          errorMessage: aadhaarError || "Required: Must be 12 digits",
          maxlength: 12,
        },
        placeholder:
          aadhaarInput?.getAttribute("placeholder") || "Your Aadhaar No",
        autocomplete: aadhaarInput?.getAttribute("autocomplete") || "off",
      });

      // Name of Entrepreneur
      const nameInput = document.querySelector(
        "#ctl00_ContentPlaceHolder1_txtownername"
      );
      const nameLabel = document
        .querySelector('label[for="ownernamee"]')
        ?.textContent?.trim();
      const nameError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RequiredFieldValidator10")
        ?.textContent?.trim();

      fields.push({
        name: "ownerName",
        type: "text",
        label: nameLabel || "Name of Entrepreneur / उद्यमी का नाम",
        validation: {
          required: true,
          errorMessage: nameError || "Required: Enter name as per Aadhaar",
          maxlength: 100,
        },
        placeholder:
          nameInput?.getAttribute("placeholder") || "Name as per Aadhaar",
        autocomplete: nameInput?.getAttribute("autocomplete") || "off",
      });

      // Aadhaar Consent Checkbox
      const consentCheckbox = document.querySelector(
        "#ctl00_ContentPlaceHolder1_chkDecarationA"
      );
      const consentLabel = consentCheckbox?.parentElement?.textContent
        ?.trim()
        .replace(/\s+/g, " ");
      const consentError = document
        .querySelector("#ctl00_ContentPlaceHolder1_CustomValidator3")
        ?.textContent?.trim();

      fields.push({
        name: "aadhaarConsent",
        type: "checkbox",
        label: consentLabel || "Aadhaar consent text",
        validation: {
          required: true,
          errorMessage: consentError || "You must agree to declarations",
        },
        defaultChecked: consentCheckbox?.hasAttribute("checked"),
      });

      return fields;
    });

    // Simulate clicking "Validate & Generate OTP" to reveal OTP field
    await page.click("#ctl00_ContentPlaceHolder1_btnValidateAadhaar");
    await page.waitForTimeout(2000); // Wait for dynamic content

    const otpField: FormField = await page.evaluate(() => {
      const otpInput = Array.from(
        document.querySelectorAll('input[type="text"]')
      ).find(
        (input) =>
          input.id.includes("otp") ||
          input.placeholder?.toLowerCase().includes("otp")
      );
      return otpInput
        ? {
            name: "otp",
            type: "text",
            label: "Enter OTP",
            validation: {
              required: true,
              pattern: "^\\d{6}$",
              errorMessage: "Required: Must be 6 digits",
              maxlength: 6,
            },
            placeholder:
              otpInput.getAttribute("placeholder") || "Enter 6-digit OTP",
            autocomplete: otpInput.getAttribute("autocomplete") || "off",
            dynamic: true,
          }
        : null;
    });

    if (otpField) step1Fields.push(otpField);

    const step1Buttons: FormButton[] = await page.evaluate(() => {
      return [
        {
          label:
            document
              .querySelector("#ctl00_ContentPlaceHolder1_btnValidateAadhaar")
              ?.getAttribute("value") || "Validate & Generate OTP",
          action: "generateOTP",
          class: "btn btn-primary",
        },
        {
          label: "Validate OTP", // Assume button exists post-OTP
          action: "validateOTP",
          class: "btn btn-primary",
          dynamic: true,
        },
      ];
    });

    // Step 2: PAN Validation
    const step2Fields: FormField[] = await page.evaluate(() => {
      const fields: FormField[] = [];

      // Type of Organization
      const orgSelect = document.querySelector(
        "#ctl00_ContentPlaceHolder1_ddlTypeofOrg"
      );
      const orgOptions = Array.from(
        orgSelect?.querySelectorAll("option") || []
      ).map((opt) => ({
        value: opt.value,
        label: opt.textContent?.trim() || "",
        disabled: opt.value === "0",
      }));
      const orgError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RequiredFieldValidaddtor4")
        ?.textContent?.trim();

      fields.push({
        name: "orgType",
        type: "select",
        label: "Type of Organisation / संगठन के प्रकार",
        options: orgOptions,
        validation: {
          required: true,
          errorMessage: orgError || "Required: Select organization type",
          invalidValue: "0",
        },
      });

      // PAN Number
      const panInput = document.querySelector(
        "#ctl00_ContentPlaceHolder1_txtPan"
      );
      const panError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RegularExpressionValidator5")
        ?.textContent?.trim();

      fields.push({
        name: "pan",
        type: "text",
        label: "PAN / पैन",
        validation: {
          required: true,
          pattern: "[A-Z]{5}[0-9]{4}[A-Z]{1}",
          errorMessage: panError || "Required: Format AAAAA9999A",
          maxlength: 10,
        },
        placeholder:
          panInput?.getAttribute("placeholder") || "Enter Pan Number",
        autocomplete: panInput?.getAttribute("autocomplete") || "off",
        style: { textTransform: "uppercase" },
      });

      // PAN Name
      const panNameInput = document.querySelector(
        "#ctl00_ContentPlaceHolder1_txtPanName"
      );
      const panNameError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RequiredFieldValidator53")
        ?.textContent?.trim();

      fields.push({
        name: "panName",
        type: "text",
        label: "Name of PAN Holder / पैन धारक का नाम",
        validation: {
          required: true,
          errorMessage: panNameError || "Required: Enter name as per PAN",
          maxlength: 100,
        },
        placeholder:
          panNameInput?.getAttribute("placeholder") || "Name as per PAN",
        autocomplete: panNameInput?.getAttribute("autocomplete") || "off",
      });

      // DOB
      const dobInput = document.querySelector(
        "#ctl00_ContentPlaceHolder1_txtdob"
      );
      const dobError = document
        .querySelector("#ctl00_ContentPlaceHolder1_RegularExpressionValidator7")
        ?.textContent?.trim();

      fields.push({
        name: "dob",
        type: "text",
        label: "DOB or DOI as per PAN / पैन के अनुसार जन्म तिथि या निगमन तिथि",
        validation: {
          required: true,
          pattern: "^\\d{2}/\\d{2}/\\d{4}$",
          errorMessage: dobError || "Required: Format DD/MM/YYYY",
          customValidator: "validDate",
        },
        placeholder: dobInput?.getAttribute("placeholder") || "DD/MM/YYYY",
        autocomplete: dobInput?.getAttribute("autocomplete") || "off",
        uiHint: "Use calendar picker (e.g., react-datepicker)",
      });

      // PAN Consent Checkbox
      const panConsentCheckbox = document.querySelector(
        "#ctl00_ContentPlaceHolder1_chkDecarationP"
      );
      const panConsentLabel = panConsentCheckbox?.parentElement?.textContent
        ?.trim()
        .replace(/\s+/g, " ");
      const panConsentError = document
        .querySelector("#ctl00_ContentPlaceHolder1_cvPAN")
        ?.textContent?.trim();

      fields.push({
        name: "panConsent",
        type: "checkbox",
        label: panConsentLabel || "PAN consent text",
        validation: {
          required: true,
          errorMessage: panConsentError || "You must agree to declarations",
        },
      });

      return fields;
    });

    const step2Buttons: FormButton[] = await page.evaluate(() => {
      return [
        {
          label:
            document
              .querySelector("#ctl00_ContentPlaceHolder1_btnValidatePan")
              ?.getAttribute("value") || "PAN Validate",
          action: "validatePAN",
          class: "btn btn-primary",
        },
      ];
    });

    // Combine into schema
    const schema: FormSchema = {
      steps: [
        {
          id: 1,
          title: "Aadhaar Validation",
          fields: step1Fields,
          buttons: step1Buttons,
          uiNotes:
            "Bootstrap form-group, labels left, inputs right. Mobile: stacked. Errors in red, hidden by default.",
        },
        {
          id: 2,
          title: "PAN Validation",
          fields: step2Fields,
          buttons: step2Buttons,
          uiNotes:
            "Bootstrap col-md-6 for grid layout. Mobile: stacked. Errors in red, hidden by default. DOB uses calendar picker.",
        },
      ],
    };

    // Write to formSchema.json
    await fs.writeFile("../formSchema.json", JSON.stringify(schema, null, 2));
    console.log("Schema written to formSchema.json");
  } catch (error) {
    console.error("Scraping error:", error);
  } finally {
    await browser.close();
  }
}

scrapeUdyamForm().catch(console.error);
