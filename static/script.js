
// =====================================
// TABLE DESIGN HELPERS
// =====================================

function getStatusBadge(isAvailable) {
    return isAvailable
        ? `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">Available</span>`
        : `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">Borrowed</span>`;
}

function getTableRowClass() {
    return "border-b border-slate-100 hover:bg-slate-50 transition";
}

function getActionButtonClass(type) {
    const styles = {
        delete: "bg-red-50 text-red-600 hover:bg-red-100",
        archive: "bg-orange-50 text-orange-600 hover:bg-orange-100",
        restore: "bg-green-50 text-green-600 hover:bg-green-100"
    };

    return `px-3 py-2 rounded-lg text-xs font-semibold transition ${styles[type]}`;
}


// =====================================
// LOAD DASHBOARD BOOKS
// =====================================

async function loadBooks() {
    const response = await fetch("/items");
    const items = await response.json();

    const books = items.filter(item => item.author !== undefined);

    const booksTable = document.getElementById("booksTable");
    booksTable.innerHTML = "";

    if (books.length === 0) {
        booksTable.innerHTML = `
            <tr>
                <td colspan="4" class="py-6 text-center text-slate-400">
                    No books found.
                </td>
            </tr>
        `;
        return;
    }

    books.forEach(book => {
        booksTable.innerHTML += `
            <tr class="${getTableRowClass()}">
                <td class="py-4 font-medium text-slate-800">${book.title}</td>
                <td class="py-4 text-slate-600">${book.author}</td>
                <td class="py-4 text-slate-500">${book.isbn}</td>
                <td class="py-4">${getStatusBadge(book.is_available)}</td>
            </tr>
        `;
    });
}


// =====================================
// LOAD STATISTICS
// =====================================

async function loadStatistics() {
    const itemsResponse = await fetch("/items");
    const items = await itemsResponse.json();

    const membersResponse = await fetch("/members");
    const members = await membersResponse.json();

    const books = items.filter(item => item.author !== undefined);
    const magazines = items.filter(item => item.issue_number !== undefined);

    const totalLoans = members.reduce(
        (total, member) => total + member.borrowed_items.length,
        0
    );

    document.getElementById("totalBooks").textContent = books.length;
    document.getElementById("totalMagazines").textContent = magazines.length;
    document.getElementById("totalMembers").textContent = members.length;
    document.getElementById("activeLoans").textContent = totalLoans;
}


// =====================================
// LOAD MEMBERS
// =====================================

async function loadMembers() {
    const response = await fetch("/members");
    const members = await response.json();

    const membersTable = document.getElementById("membersTable");
    membersTable.innerHTML = "";

    if (members.length === 0) {
        membersTable.innerHTML = `
            <tr>
                <td colspan="4" class="py-6 text-center text-slate-400">
                    No members registered.
                </td>
            </tr>
        `;
        return;
    }

    members.forEach(member => {
        membersTable.innerHTML += `
            <tr class="${getTableRowClass()}">
                <td class="py-4 text-slate-500">${member.id}</td>
                <td class="py-4 font-medium text-slate-800">${member.name}</td>
                <td class="py-4">
                    <span class="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">
                        ${member.borrowed_items.length}
                    </span>
                </td>
                <td class="py-4">
                    <button
                        onclick="deleteMember(${member.id})"
                        class="${getActionButtonClass("delete")}"
                    >
                        Delete
                    </button>
                </td>
            </tr>
        `;
    });
}


// =====================================
// LOAD ALL BOOKS
// =====================================

async function loadAllBooks() {
    const response = await fetch("/items");
    const items = await response.json();

    const books = items.filter(item => item.author !== undefined);

    const allBooksTable = document.getElementById("allBooksTable");
    allBooksTable.innerHTML = "";

    if (books.length === 0) {
        allBooksTable.innerHTML = `
            <tr>
                <td colspan="6" class="py-6 text-center text-slate-400">
                    No books found.
                </td>
            </tr>
        `;
        return;
    }

    books.forEach(book => {
        allBooksTable.innerHTML += `
            <tr class="${getTableRowClass()}">
                <td class="py-4 text-slate-500">${book.id}</td>
                <td class="py-4 font-medium text-slate-800">${book.title}</td>
                <td class="py-4 text-slate-600">${book.author}</td>
                <td class="py-4 text-slate-500">${book.isbn}</td>
                <td class="py-4">${getStatusBadge(book.is_available)}</td>
                <td class="py-4">
                    <button
                        onclick="archiveBook(${book.id})"
                        class="${getActionButtonClass("archive")}"
                    >
                        Archive
                    </button>
                </td>
            </tr>
        `;
    });
}


// =====================================
// LOAD MAGAZINES
// =====================================

async function loadMagazines() {
    const response = await fetch("/items");
    const items = await response.json();

    const magazines = items.filter(item => item.issue_number !== undefined);

    const magazinesTable = document.getElementById("magazinesTable");
    magazinesTable.innerHTML = "";

    if (magazines.length === 0) {
        magazinesTable.innerHTML = `
            <tr>
                <td colspan="5" class="py-6 text-center text-slate-400">
                    No magazines found.
                </td>
            </tr>
        `;
        return;
    }

    magazines.forEach(magazine => {
        magazinesTable.innerHTML += `
            <tr class="${getTableRowClass()}">
                <td class="py-4 text-slate-500">${magazine.id}</td>
                <td class="py-4 font-medium text-slate-800">${magazine.title}</td>
                <td class="py-4 text-slate-600">${magazine.issue_number}</td>
                <td class="py-4">${getStatusBadge(magazine.is_available)}</td>
                <td class="py-4">
                    <button
                        onclick="archiveMagazine(${magazine.id})"
                        class="${getActionButtonClass("archive")}"
                    >
                        Archive
                    </button>
                </td>
            </tr>
        `;
    });
}


// =====================================
// LOAD ARCHIVED ITEMS
// =====================================

async function loadArchivedItems() {
    try {
        const response = await fetch("/archived-items");

        if (!response.ok) {
            throw new Error("Could not load archived items.");
        }

        const items = await response.json();

        const archivedItemsTable = document.getElementById("archivedItemsTable");

        archivedItemsTable.innerHTML = "";

        if (items.length === 0) {
            archivedItemsTable.innerHTML = `
                <tr>
                    <td colspan="4" class="py-6 text-center text-slate-400">
                        No archived items found.
                    </td>
                </tr>
            `;
            return;
        }

        items.forEach(item => {
            const type = item.author !== undefined ? "Book" : "Magazine";

            archivedItemsTable.innerHTML += `
                <tr class="${getTableRowClass()}">
                    <td class="py-4 text-slate-500">${item.id}</td>
                    <td class="py-4 font-medium text-slate-800">${item.title}</td>
                    <td class="py-4">
                        <span class="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-semibold">
                            ${type}
                        </span>
                    </td>
                    <td class="py-4">
                        <button
                            onclick="restoreItem(${item.id})"
                            class="${getActionButtonClass("restore")}"
                        >
                            Restore
                        </button>
                    </td>
                </tr>
            `;
        });

    } catch (error) {
        console.error("Error loading archived items:", error);
        alert("Could not load archived items.");
    }
}


// =====================================
// LOAD LOANS
// =====================================

async function loadLoans() {
    const response = await fetch("/loans");
    const loans = await response.json();

    const loansTable = document.getElementById("loansTable");
    loansTable.innerHTML = "";

    if (loans.length === 0) {
        loansTable.innerHTML = `
            <tr>
                <td colspan="5" class="py-6 text-center text-slate-400">
                    No active loans found.
                </td>
            </tr>
        `;
        return;
    }

    loans.forEach(loan => {
        loansTable.innerHTML += `
            <tr class="${getTableRowClass()}">
                <td class="py-4 text-slate-500">${loan.member_id}</td>
                <td class="py-4 font-medium text-slate-800">${loan.member_name}</td>
                <td class="py-4 text-slate-500">${loan.item_id}</td>
                <td class="py-4 text-slate-700">${loan.item_title}</td>
                <td class="py-4 text-slate-500">${loan.borrowed_date}</td>
            </tr>
        `;
    });
}


loadLoans();


// =====================================
// NAVIGATION BETWEEN SECTIONS
// =====================================

const sections = {
    dashboard: document.getElementById("dashboardSection"),
    books: document.getElementById("booksSection"),
    magazines: document.getElementById("magazinesSection"),
    members: document.getElementById("membersSection"),
    loans: document.getElementById("loansSection"),
    borrowReturn: document.getElementById("borrowReturnSection"),
    archivedItems: document.getElementById("archivedItemsSection")
};

const links = {
    dashboard: document.getElementById("dashboardLink"),
    books: document.getElementById("booksLink"),
    magazines: document.getElementById("magazinesLink"),
    members: document.getElementById("membersLink"),
    loans: document.getElementById("loansLink"),
    borrowReturn: document.getElementById("borrowReturnLink"),
    archivedItems: document.getElementById("archivedItemsLink")
};


function showSection(sectionName) {
    Object.values(sections).forEach(section => {
        section.classList.add("hidden");
    });

    sections[sectionName].classList.remove("hidden");
}


Object.keys(links).forEach(sectionName => {
    links[sectionName].addEventListener("click", function(event) {
        event.preventDefault();
        showSection(sectionName);
    });
});


// =====================================
// LOAD DATA
// =====================================

loadBooks();
loadStatistics();
loadMembers();
loadAllBooks();
loadMagazines();
loadArchivedItems();


// =====================================
// AUTOCOMPLETE - BORROW & RETURN
// =====================================

const borrowForm = document.getElementById("borrowForm");
const returnForm = document.getElementById("returnForm");

const borrowMemberInput = document.getElementById("borrowMemberId");
const borrowItemInput = document.getElementById("borrowItemId");

const returnMemberInput = document.getElementById("returnMemberId");
const returnItemInput = document.getElementById("returnItemId");

const borrowMembersList = document.getElementById("borrowMembersList");
const borrowItemsList = document.getElementById("borrowItemsList");

const returnMembersList = document.getElementById("returnMembersList");
const returnItemsList = document.getElementById("returnItemsList");


const borrowMemberOptions = new Map();
const borrowItemOptions = new Map();

const returnMemberOptions = new Map();
const returnItemOptions = new Map();


let membersData = [];
let activeLoansData = [];


function addSuggestion(datalist, map, label, id) {
    const option = document.createElement("option");
    option.value = label;

    datalist.appendChild(option);
    map.set(label, id);
}


async function loadFormOptions() {
    try {
        const [membersResponse, itemsResponse, loansResponse] =
            await Promise.all([
                fetch("/members"),
                fetch("/items"),
                fetch("/loans")
            ]);

        if (!membersResponse.ok || !itemsResponse.ok || !loansResponse.ok) {
            throw new Error("Could not load form options.");
        }

        membersData = await membersResponse.json();
        const itemsData = await itemsResponse.json();
        activeLoansData = await loansResponse.json();


        // BORROW - Member suggestions

        borrowMembersList.replaceChildren();
        borrowMemberOptions.clear();

        membersData.forEach(member => {
            const label = `${member.name} (ID: ${member.id})`;

            addSuggestion(
                borrowMembersList,
                borrowMemberOptions,
                label,
                member.id
            );
        });


        // BORROW - Available book suggestions

        borrowItemsList.replaceChildren();
        borrowItemOptions.clear();

        const availableBooks = itemsData.filter(item =>
            item.author !== undefined &&
            item.is_available === true
        );

        availableBooks.forEach(book => {
            const label = `${book.title} (ID: ${book.id})`;

            addSuggestion(
                borrowItemsList,
                borrowItemOptions,
                label,
                book.id
            );
        });


        // RETURN - Members with active loans

        returnMembersList.replaceChildren();
        returnMemberOptions.clear();

        const membersWithLoans = membersData.filter(member =>
            activeLoansData.some(loan =>
                loan.member_id === member.id
            )
        );

        membersWithLoans.forEach(member => {
            const label = `${member.name} (ID: ${member.id})`;

            addSuggestion(
                returnMembersList,
                returnMemberOptions,
                label,
                member.id
            );
        });

    } catch (error) {
        console.error("Error loading form options:", error);
    }
}


// BORROW - Validate member selection

borrowMemberInput.addEventListener("input", function() {
    const selectedId = borrowMemberOptions.get(this.value);

    if (selectedId === undefined) {
        borrowItemInput.value = "";
    }
});


// BORROW - Validate book selection

borrowItemInput.addEventListener("input", function() {
    const selectedId = borrowItemOptions.get(this.value);
});


// RETURN - Select member

returnMemberInput.addEventListener("input", function() {
    const memberId = returnMemberOptions.get(this.value);

    returnItemInput.value = "";

    returnItemsList.replaceChildren();
    returnItemOptions.clear();

    if (memberId === undefined) {
        return;
    }

    const memberLoans = activeLoansData.filter(loan =>
        loan.member_id === memberId
    );

    memberLoans.forEach(loan => {
        const label = `${loan.item_title} (ID: ${loan.item_id})`;

        addSuggestion(
            returnItemsList,
            returnItemOptions,
            label,
            loan.item_id
        );
    });
});


// RETURN - Validate item selection

returnItemInput.addEventListener("input", function() {
    const selectedId = returnItemOptions.get(this.value);
});


// =====================================
// BORROW FORM SUBMISSION
// =====================================

borrowForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const memberId = borrowMemberOptions.get(borrowMemberInput.value);
    const itemId = borrowItemOptions.get(borrowItemInput.value);

    if (memberId === undefined || itemId === undefined) {
        alert("Please select a valid member and book from the suggestions.");
        return;
    }

    try {
        const response = await fetch(
            `/members/${memberId}/borrow/${itemId}`,
            {
                method: "POST"
            }
        );

        const result = await response.json();

        if (response.ok) {
            alert("Item borrowed successfully!");

            borrowForm.reset();

            await Promise.all([
                loadLoans(),
                loadMembers(),
                loadStatistics(),
                loadFormOptions()
            ]);

        } else {
            alert(result.detail || "Could not borrow this item.");
        }

    } catch (error) {
        console.error("Borrow error:", error);
        alert("Something went wrong. Please try again.");
    }
});


// =====================================
// RETURN FORM SUBMISSION
// =====================================

returnForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const memberId = returnMemberOptions.get(returnMemberInput.value);
    const itemId = returnItemOptions.get(returnItemInput.value);

    if (memberId === undefined || itemId === undefined) {
        alert("Please select a valid member and active loan from the suggestions.");
        return;
    }

    try {
        const response = await fetch(
            `/members/${memberId}/return/${itemId}`,
            {
                method: "POST"
            }
        );

        const result = await response.json();

        if (response.ok) {
            alert("Item returned successfully!");

            returnForm.reset();

            await Promise.all([
                loadLoans(),
                loadMembers(),
                loadStatistics(),
                loadFormOptions()
            ]);

        } else {
            alert(result.detail || "Could not return this item.");
        }

    } catch (error) {
        console.error("Return error:", error);
        alert("Something went wrong. Please try again.");
    }
});


// Load autocomplete suggestions when the page opens

loadFormOptions();


// =====================================
// ADD BOOK FORM
// =====================================

const addBookForm = document.getElementById("addBookForm");


function getApiErrorMessage(result) {
    const detail = result?.detail ?? result;

    if (typeof detail === "string") {
        return detail;
    }

    if (Array.isArray(detail)) {
        return detail.map(error => {
            if (error.msg) {
                return `${error.loc?.join(".") || "Error"}: ${error.msg}`;
            }

            return JSON.stringify(error);
        }).join("\n");
    }

    return JSON.stringify(detail, null, 2);
}


addBookForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = document.getElementById("bookTitle").value.trim();
    const author = document.getElementById("bookAuthor").value.trim();
    const isbn = document.getElementById("bookIsbn").value.trim();

    const bookData = {
        title: title,
        author: author,
        isbn: isbn
    };

    try {
        const response = await fetch("/books", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(bookData)
        });

        const responseText = await response.text();

        let result;

        try {
            result = responseText ? JSON.parse(responseText) : {};
        } catch {
            result = { detail: responseText };
        }

        console.log("API response:", result);

        if (response.ok) {
            alert("Book added successfully!");

            addBookForm.reset();

            await Promise.all([
                loadBooks(),
                loadAllBooks(),
                loadStatistics(),
                loadFormOptions()
            ]);

        } else {
            alert(getApiErrorMessage(result));
        }

    } catch (error) {
        console.error("Error adding book:", error);
        alert("Request failed: " + error.message);
    }
});


// =====================================
// ADD MAGAZINE FORM
// =====================================

document.getElementById("addMagazineForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const title = document.getElementById("magazineTitle").value.trim();
    const issueNumber = document.getElementById("magazineIssue").value;

    try {
        const response = await fetch("/magazines", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: title,
                issue_number: Number(issueNumber)
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Could not add magazine.");
        }

        alert(data.message);

        document.getElementById("addMagazineForm").reset();

        await Promise.all([
            loadMagazines(),
            loadStatistics(),
            loadFormOptions()
        ]);

    } catch (error) {
        alert(error.message);
    }
});


// =====================================
// ADD MEMBER FORM
// =====================================

const addMemberForm = document.getElementById("addMemberForm");

addMemberForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("memberName").value.trim();

    try {
        const response = await fetch("/members", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert(`${result.message}\nMember ID: ${result.id}`);

            addMemberForm.reset();

            await Promise.all([
                loadMembers(),
                loadStatistics(),
                loadFormOptions()
            ]);

        } else {
            alert(getApiErrorMessage(result));
        }

    } catch (error) {
        console.error("Error registering member:", error);
        alert("Something went wrong. Please try again.");
    }
});


// =====================================
// DELETE MEMBER
// =====================================

async function deleteMember(memberId) {
    const confirmed = confirm("Are you sure you want to delete this member?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/members/${memberId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(getApiErrorMessage(result));
            return;
        }

        alert(result.message);

        await loadMembers();
        await loadStatistics();
        await loadFormOptions();

    } catch (error) {
        console.error("Error deleting member:", error);
        alert("Something went wrong. Please try again.");
    }
}


// =====================================
// ARCHIVE BOOK
// =====================================

async function archiveBook(bookId) {
    const confirmed = confirm("Are you sure you want to archive this book?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/books/${bookId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(getApiErrorMessage(result));
            return;
        }

        alert(result.message);

        await Promise.all([
            loadBooks(),
            loadAllBooks(),
            loadStatistics(),
            loadFormOptions(),
            loadArchivedItems()
        ]);

    } catch (error) {
        console.error("Error archiving book:", error);
        alert("Something went wrong. Please try again.");
    }
}


// =====================================
// ARCHIVE MAGAZINE
// =====================================

async function archiveMagazine(magazineId) {
    const confirmed = confirm("Are you sure you want to archive this magazine?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/magazines/${magazineId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(getApiErrorMessage(result));
            return;
        }

        alert(result.message);

        await Promise.all([
            loadMagazines(),
            loadStatistics(),
            loadFormOptions(),
            loadArchivedItems()
        ]);

    } catch (error) {
        console.error("Error archiving magazine:", error);
        alert("Something went wrong. Please try again.");
    }
}


// =====================================
// RESTORE ARCHIVED ITEM
// =====================================

async function restoreItem(itemId) {
    const confirmed = confirm("Are you sure you want to restore this item?");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`/items/${itemId}/restore`, {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(getApiErrorMessage(result));
            return;
        }

        alert(result.message);

        await Promise.all([
            loadArchivedItems(),
            loadBooks(),
            loadAllBooks(),
            loadMagazines(),
            loadStatistics(),
            loadFormOptions()
        ]);

    } catch (error) {
        console.error("Error restoring item:", error);
        alert("Something went wrong. Please try again.");
    }
}
