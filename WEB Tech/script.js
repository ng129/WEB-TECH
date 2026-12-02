function toggleButton() {
    const agreement = document.getElementById("agreement");
    const joinBtn = document.getElementById("joinBtn");
    joinBtn.disabled = !agreement.checked;
}

function clearError(id) {
    document.getElementById(id).innerText = "";
}

function showError(id, msg) {
    document.getElementById(id).innerText = msg;
}

function validateForm() {
    let isValid = true;
    
    const fields = ["errFullName", "errAge", "errMobile", "errEmail", "errPassword", "errConfirmPassword", "errPlan", "errStartDate", "errWorkoutTime", "errMainTrainer", "errBackupTrainer", "errFamilyAddons"];
    for (let i = 0; i < fields.length; i++) {
        clearError(fields[i]);
    }
    document.getElementById("finalMessage").innerHTML = "";

    const fullName = document.getElementById("fullName").value;
    if (fullName === "") {
        showError("errFullName", "Your full name is missing.");
        isValid = false;
    } else if (fullName.length < 3) {
        showError("errFullName", "Full name is too short (minimum 3 letters).");
        isValid = false;
    } else {
        let hasSymbol = false;
        for (let i = 0; i < fullName.length; i++) {
            let c = fullName.charAt(i).toUpperCase();
            if (!(c >= "A" && c <= "Z") && c !== " ") {
                hasSymbol = true;
                break;
            }
        }
        if (hasSymbol) {
            showError("errFullName", "Digits and symbols are not allowed in the full name.");
            isValid = false;
        }
    }

    const age = document.getElementById("age").value;
    if (age === "" || isNaN(age) || Number(age) < 16 || Number(age) > 65) {
        showError("errAge", "Age must be a number from 16 to 65.");
        isValid = false;
    }

    const mobile = document.getElementById("mobile").value;
    let isDigitsOnly = true;
    for (let i = 0; i < mobile.length; i++) {
        if (mobile.charAt(i) < "0" || mobile.charAt(i) > "9") {
            isDigitsOnly = false;
            break;
        }
    }
    if (mobile.length !== 11 || !isDigitsOnly || mobile.indexOf("01") !== 0 || mobile.charAt(2) < "3") {
        showError("errMobile", "Enter a valid mobile number (11 digits, starting with 013 to 019).");
        isValid = false;
    }

    const email = document.getElementById("email").value;
    if (email === "") {
        showError("errEmail", "Email cannot be left empty.");
        isValid = false;
    } else if (email.indexOf(" ") !== -1 || email.indexOf("@") === -1 || email.indexOf("@") === 0 || email.indexOf(".", email.indexOf("@")) === -1) {
        showError("errEmail", "This email does not look right.");
        isValid = false;
    }

    const password = document.getElementById("password").value;
    let hasCap = false;
    let hasDig = false;
    for (let i = 0; i < password.length; i++) {
        let c = password.charAt(i);
        if (c >= "A" && c <= "Z") hasCap = true;
        if (c >= "0" && c <= "9") hasDig = true;
    }
    if (password.length < 8) {
        showError("errPassword", "Use a password of 8 or more characters.");
        isValid = false;
    } else if (!hasCap || !hasDig) {
        showError("errPassword", "Password needs at least one capital letter and one digit.");
        isValid = false;
    }

    const confirmPassword = document.getElementById("confirmPassword").value;
    if (confirmPassword !== password || confirmPassword === "") {
        showError("errConfirmPassword", "The two passwords are not the same.");
        isValid = false;
    }

    const plan = document.getElementById("plan").value;
    if (plan === "Select Plan") {
        showError("errPlan", "Please choose a plan.");
        isValid = false;
    }

    const startDate = document.getElementById("startDate").value;
    if (startDate === "") {
        showError("errStartDate", "Please pick a start date.");
        isValid = false;
    }

    const workoutRadios = document.getElementsByName("workoutTime");
    let isTimeSelected = false;
    for (let i = 0; i < workoutRadios.length; i++) {
        if (workoutRadios[i].checked) {
            isTimeSelected = true;
            break;
        }
    }
    if (!isTimeSelected) {
        showError("errWorkoutTime", "Please choose a workout time.");
        isValid = false;
    }

    const mainTrainer = document.getElementById("mainTrainer").value;
    const backupTrainer = document.getElementById("backupTrainer").value;
    if (mainTrainer === "Select Trainer") {
        showError("errMainTrainer", "Please choose a main trainer.");
        isValid = false;
    }
    if (backupTrainer === "Select Trainer") {
        showError("errBackupTrainer", "Please choose a backup trainer.");
        isValid = false;
    } else if (mainTrainer !== "Select Trainer" && mainTrainer === backupTrainer) {
        showError("errBackupTrainer", "Backup trainer must be different from the main trainer.");
        isValid = false;
    }

    const addons = document.getElementById("familyAddons").value;
    if (addons === "" || isNaN(addons) || addons.indexOf(".") !== -1 || Number(addons) < 0 || Number(addons) > 3) {
        showError("errFamilyAddons", "Add-ons must be a whole number from 0 to 3.");
        isValid = false;
    }

    if (!isValid) return false;

    let baseFee = 0;
    if (plan === "Monthly") baseFee = 1500;
    else if (plan === "Quarterly") baseFee = 4000;
    else if (plan === "Yearly") baseFee = 14000;
    
    const totalFee = baseFee + (Number(addons) * 500);

    const finalMsg = document.getElementById("finalMessage");
    finalMsg.innerHTML = `<div class="success-box">Welcome, ${fullName}! Your ${plan} membership starts on ${startDate}. Total payable: ${totalFee} Taka.</div>`;

    document.getElementById("fullName").value = "";
    document.getElementById("age").value = "";
    document.getElementById("mobile").value = "";
    document.getElementById("email").value = "";
    document.getElementById("password").value = "";
    document.getElementById("confirmPassword").value = "";
    document.getElementById("plan").value = "Select Plan";
    document.getElementById("startDate").value = "";
    for (let i = 0; i < workoutRadios.length; i++) {
        workoutRadios[i].checked = false;
    }
    document.getElementById("mainTrainer").value = "Select Trainer";
    document.getElementById("backupTrainer").value = "Select Trainer";
    document.getElementById("familyAddons").value = "";
    
    const agreement = document.getElementById("agreement");
    agreement.checked = false;
    document.getElementById("joinBtn").disabled = true;

    return false;
}