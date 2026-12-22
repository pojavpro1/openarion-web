

class Dropdown {
    constructor(selector, onChange) {
        this.dropdown = document.querySelector(selector)
        this.toggleButton = this.dropdown.querySelector('.dropdown-toggle')
        this.onChange = onChange

        this.defaultText = this.toggleButton.querySelector("span").innerText

        this.menu = this.dropdown.querySelector('.dropdown-menu')
        
        this.selectItem = this.selectItem.bind(this)
        this.toggleButton.addEventListener('click', this.toggleDropdown.bind(this))
        document.addEventListener('click', this.closeDropdown.bind(this))

        this.lists = this.dropdown.querySelectorAll('li')
        this.lists.forEach(e => {
            e.addEventListener("click", () => this.selectItem(e))}
        )

        this.value = ""

        this.dropDownInput = this.dropdown.querySelector(".dropdown-input")

    }
  
    toggleDropdown() {
        this.menu.style.display = (this.menu.style.display === 'block') ? 'none' : 'block'
    }

    selectItem(ele){

        const selectedInput = this.toggleButton.querySelector(".dropdown-select-text")
        const selectIcon =  this.toggleButton.querySelector(".dropdown-select-icon")

        this.value = ele.querySelector(".dropdown-text").innerText.trim()

        if (selectIcon && ele.querySelector(".dropdown-menu-icon")){
            selectIcon.style.visibility = ""
            selectIcon.setAttribute("src", ele.querySelector(".dropdown-menu-icon").src)
            selectIcon.setAttribute("alt", ele.innerText)
        }else{
            selectIcon.style.visibility = "hidden"
        }

        selectedInput.innerText = ele.querySelector(".dropdown-text").innerText.trim()
        
        if(this.dropDownInput)
            this.dropDownInput.value = this.value

        if (this.onChange){
            this.onChange(this.value)
        }

        this.closeDropdown()

    }

    closeDropdown(event) {
        if (event === undefined || !this.dropdown.contains(event.target)) {
            this.menu.style.display = 'none'
        }
        document.removeEventListener('click', this.closeDropdown.bind(this))
    }
}


class Prompt{

    constructor(target){
        this.playground = document.querySelector(target)

        this.promptWindow = this.playground.querySelector(".prompt-container")

        this.chatModel = "gpt-oss 120b"

        this.promptList = []

        this.answer = this.answer.bind(this)
        this.addPrompt = this.addPrompt.bind(this)
        this.setAIModel = this.setAIModel.bind(this)
    }

    setAIModel(model){
        this.chatModel = model.toLowerCase()
    }

    scrollToEnd(){
        setTimeout(() => {
            this.promptWindow.scrollTop = this.promptWindow.scrollHeight
        }, 150)
    }

    addPrompt(msg){

        if (this.promptList.length === 0)
            this.promptWindow.innerHTML = ""

        this.promptList.push(msg)

        const row = document.createElement("div")
        row.classList.add("tw-w-full", "tw-flex", "tw-p-2", "msg-in")

        const bubble = document.createElement("div")
        bubble.classList.add("tw-w-fit", "tw-ml-auto", "tw-p-2", "tw-rounded-xl",
                            "tw-bg-gray-100", "dark:tw-bg-[#171717]")
        bubble.textContent = msg

        row.appendChild(bubble)
        this.promptWindow.appendChild(row)

        this.scrollToEnd()
        setTimeout(this.answer, 250)
    }

    // typing indicator shown while the visitor is handed over to OpenArion
    answer(){

        const row = document.createElement("div")
        row.classList.add("tw-w-full", "tw-flex", "tw-p-2", "msg-in")

        const bubble = document.createElement("div")
        bubble.classList.add("tw-w-fit", "tw-mr-auto", "tw-p-2", "tw-flex", "tw-items-center", "tw-gap-3")
        bubble.innerHTML = '<span class="typing-dots"><i></i><i></i><i></i></span><span>Opening OpenArion\u2026</span>'

        row.appendChild(bubble)
        this.promptWindow.appendChild(row)

        this.scrollToEnd()
    }

}
