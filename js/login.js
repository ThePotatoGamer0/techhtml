document.addEventListener("submit", async (e) => {
    const form = e.target;
    if (!form || form.name !== "myform") return;

    e.preventDefault();

    const uname = form["uname"].value.trim();
    const pword = form["pword"].value.trim();

    if (uname === "") {
        await alert("Username must be entered");
        return;
    } else if (uname !== "admin") {
        await alert("No User with that name can be found");
        return;
    }

    if (pword === "") {
        await alert("Password must be entered");
        return;
    } else if (pword !== "password123") {
        await alert("Password is incorrect");
        return;
    }

    form.submit();
});

function init_login() {
    console.log("Login script loaded");
}

init_login();