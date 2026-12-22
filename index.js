// initialization

const OPENARION_URL = "/app/"

// logos used for the favicon (the header and footer logos are set in index.html)
const LOGO_LIGHT = "/assets/images/brand-logos/logo-light.png"
const LOGO_DARK = "/assets/images/brand-logos/logo-dark.png"

const RESPONSIVE_WIDTH = 1024

// Keep the original landing design while routing its navigation into the new platform.
document.querySelectorAll("header nav a.header-links").forEach(link => {
    const label = link.textContent.trim().toLowerCase()
    if (label.includes("api")) link.href = "/docs/"
    else if (label.includes("blog")) link.href = "/blog/"
    else if (label.includes("solutions")) link.href = "/solutions/"
})
const primaryNav = document.querySelector("header nav")
if (primaryNav) {
    const platformLink = document.createElement("a")
    platformLink.className = "header-links"
    platformLink.href = "/app/"
    platformLink.textContent = "Platform"
    primaryNav.insertBefore(platformLink, primaryNav.firstElementChild)
    const pricingLink = document.createElement("a")
    pricingLink.className = "header-links"
    pricingLink.href = "/pricing/"
    pricingLink.textContent = "Pricing"
    primaryNav.appendChild(pricingLink)
}
document.querySelectorAll('a').forEach(link => {
    if (link.textContent.trim().toLowerCase().includes("launch playground")) link.href = "/app/"
})


let headerWhiteBg = false
let isHeaderCollapsed = window.innerWidth < RESPONSIVE_WIDTH
const collapseBtn = document.getElementById("collapse-btn")
const collapseHeaderItems = document.getElementById("collapsed-header-items")

const navToggle = document.querySelector("#nav-dropdown-toggle-0")
const navDropdown = document.querySelector("#nav-dropdown-list-0")


function onHeaderClickOutside(e) {

    if (!collapseHeaderItems.contains(e.target)) {
        toggleHeader()
    }

}


function toggleHeader() {
    if (isHeaderCollapsed) {
        // collapseHeaderItems.classList.remove("max-md:tw-opacity-0")
        collapseHeaderItems.classList.add("max-lg:!tw-opacity-100", "tw-min-h-[90vh]")
        collapseHeaderItems.style.height = "90vh"
        collapseBtn.classList.remove("bi-list")
        collapseBtn.classList.add("bi-x", "max-lg:tw-fixed")
        isHeaderCollapsed = false

        document.body.classList.add("modal-open")

        setTimeout(() => window.addEventListener("click", onHeaderClickOutside), 1)

    } else {
        collapseHeaderItems.classList.remove("max-lg:!tw-opacity-100", "tw-min-h-[90vh]")
        collapseHeaderItems.style.height = "0vh"
        
        collapseBtn.classList.remove("bi-x", "max-lg:tw-fixed")  
        
        collapseBtn.classList.add("bi-list")
        document.body.classList.remove("modal-open")

        isHeaderCollapsed = true
        window.removeEventListener("click", onHeaderClickOutside)

    }
}

function responsive() {
    if (!isHeaderCollapsed){
        toggleHeader()
    }

    if (window.innerWidth > RESPONSIVE_WIDTH) {
        collapseHeaderItems.style.height = ""
        navToggle.addEventListener("mouseenter", openNavDropdown)
        navToggle.addEventListener("mouseleave", navMouseLeave)

    } else {
        isHeaderCollapsed = true
        navToggle.removeEventListener("mouseenter", openNavDropdown)
        navToggle.removeEventListener("mouseleave", navMouseLeave)
    }
}
responsive()
window.addEventListener("resize", responsive)

/** Dark and light theme */

function updateFavicon() {
    const favicon = document.getElementById("favicon");
    if (!favicon) return;

    const isDark = document.documentElement.classList.contains("tw-dark");
    favicon.href = isDark ? LOGO_DARK : LOGO_LIGHT;
}

if (localStorage.getItem('color-mode') === 'dark' || (!('color-mode' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('tw-dark')
    updateToggleModeBtn()
    updateFavicon();
} else {
    document.documentElement.classList.remove('tw-dark')
    updateToggleModeBtn()
    updateFavicon();
}

function toggleMode() {
    document.documentElement.classList.toggle("tw-dark");
    updateToggleModeBtn();
    updateFavicon();
}

function updateToggleModeBtn(){

    const toggleIcon = document.querySelector("#toggle-mode-icon")
    
    if (document.documentElement.classList.contains("tw-dark")){
        // dark mode
        toggleIcon.classList.remove("bi-sun")
        toggleIcon.classList.add("bi-moon")
        localStorage.setItem("color-mode", "dark")
        
    }else{
        toggleIcon.classList.add("bi-sun")
        toggleIcon.classList.remove("bi-moon")
        localStorage.setItem("color-mode", "light")
    }

}


const promptWindow =  new Prompt("#openarion-playground")
const promptForm = document.querySelector("#prompt-form")
const promptInput = promptForm.querySelector("input[name='prompt']")
const sendBtn = promptForm.querySelector(".send-btn")

let isRedirecting = false

promptInput.addEventListener("input", () => {
    sendBtn.classList.toggle("ready", promptInput.value.trim().length > 0)
})

// sending a prompt hands the visitor over to OpenArion
promptForm.addEventListener("submit", (event) => {
    event.preventDefault()

    if (isRedirecting)
        return false

    isRedirecting = true

    const value = promptInput.value.trim()
    let delay = 0

    if (value){
        promptWindow.addPrompt(value)
        promptInput.value = ""
        delay = 1100
    }

    promptForm.querySelectorAll("input, button").forEach(e => {e.disabled = true})

    setTimeout(() => {window.location.href = OPENARION_URL}, delay)

    return false
})

const dropdowns = document.querySelectorAll('.dropdown')
dropdowns.forEach(dropdown => new Dropdown(`#${dropdown.id}`, promptWindow.setAIModel))


navToggle.addEventListener("click", toggleNavDropdown)
navDropdown.addEventListener("mouseleave", closeNavDropdown)

function toggleNavDropdown(){

    if (navDropdown.getAttribute("data-open") === "true"){
        closeNavDropdown()
    }else{
        openNavDropdown()
    }
}

function navMouseLeave(){
    setTimeout(closeNavDropdown, 100)
}

function openNavDropdown(event){

    navDropdown.classList.add("tw-opacity-100", "tw-scale-100", 
                            "max-lg:tw-min-h-[450px]", "max-lg:!tw-h-fit", "tw-min-w-[320px]")
    
    navDropdown.setAttribute("data-open", true)

}

function closeNavDropdown(event){

    // console.log("event target: ", event.target, event.target.contains(navDropdown))
    
    if (navDropdown.matches(":hover")){
        return
    }

    navDropdown.classList.remove("tw-opacity-100", "tw-scale-100", 
        "max-lg:tw-min-h-[450px]", "tw-min-w-[320px]", "max-lg:!tw-h-fit",)

    navDropdown.setAttribute("data-open", false)

}


/**
 * Animations
 */

const typed = new Typed('#prompts-sample', {
    strings: ["How to solve a rubik's cube? Step by step guide", 
                "What's OpenArion playground?", 
                "How to build an AI SaaS App?", 
                "How to integrate the OpenArion API?"],
    typeSpeed: 80,
    smartBackspace: true, 
    loop: true,
    backDelay: 2000,
})

gsap.registerPlugin(ScrollTrigger)


gsap.to(".reveal-up", {
    opacity: 0,
    y: "100%",
})


// straightens the slanting image
gsap.to("#dashboard", {

    scale: 1,
    translateY: 0,
    // translateY: "0%",
    rotateX: "0deg",
    scrollTrigger: {
        trigger: "#hero-section",
        start: window.innerWidth > RESPONSIVE_WIDTH ? "top 95%" : "top 70%",
        end: "bottom bottom",
        scrub: 1,
        // markers: true,
    }

})

const faqAccordion = document.querySelectorAll('.faq-accordion')

faqAccordion.forEach(function (btn) {
    btn.addEventListener('click', function () {
        this.classList.toggle('active')

        // Toggle 'rotate' class to rotate the arrow
        let content = this.nextElementSibling
        let icon = this.querySelector(".bi-plus")

        // content.classList.toggle('!tw-hidden')
        if (content.style.maxHeight === '240px') {
            content.style.maxHeight = '0px'
            content.style.padding = '0px 18px'
            icon.style.transform = "rotate(0deg)"
            
        } else {
            content.style.maxHeight = '240px'
            content.style.padding = '20px 18px'
            icon.style.transform = "rotate(45deg)"
        }
    })
})



// ------------- reveal section animations ---------------

const sections = gsap.utils.toArray("section")

sections.forEach((sec) => {

    const revealUptimeline = gsap.timeline({paused: true, 
                                            scrollTrigger: {
                                                            trigger: sec,
                                                            start: "10% 80%", // top of trigger hits the top of viewport
                                                            end: "20% 90%",
                                                            // markers: true,
                                                            // scrub: 1,
                                                        }})

    revealUptimeline.to(sec.querySelectorAll(".reveal-up"), {
        opacity: 1,
        duration: 0.8,
        y: "0%",
        stagger: 0.2,
    })


})