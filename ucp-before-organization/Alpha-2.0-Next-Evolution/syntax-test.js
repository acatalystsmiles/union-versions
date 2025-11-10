// Test the specific problematic area
function testSyntax() {
    const isGuest = true;
    const currentUser = null;
    const loginStatus = { textContent: '' };
    const dropdown = { innerHTML: '' };
    
    if (isGuest) {
        loginStatus.textContent = '👤 Continue as Guest';
        // Show login form in dropdown
        dropdown.innerHTML = `
            <div class="text-center mb-4">
                <div class="text-lg font-semibold text-white">Account</div>
                <div class="text-sm text-slate-300">Login for personalized features</div>
            </div>
            
            <div id="hoverAuthLogin" class="space-y-3">
                <input type="email" id="hoverLoginEmail" placeholder="Email" class="w-full p-2 rounded border border-slate-600 bg-slate-700 text-white text-sm">
                <input type="password" id="hoverLoginPassword" placeholder="Password" class="w-full p-2 rounded border border-slate-600 bg-slate-700 text-white text-sm">
                <div class="flex gap-2">
                    <button id="hoverLoginBtn" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm">Login</button>
                    <button id="hoverRegisterBtn" class="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm">Register</button>
                </div>
            </div>
            
            <div class="text-center mt-3">
                <div class="text-xs text-slate-400">Why create an account?</div>
                <div class="text-xs text-slate-300 mt-1">• Save favorites across devices<br>• Get personalized insights<br>• Track your civic engagement</div>
            </div>
        `;
        // Re-attach event listeners
        console.log('Would re-attach listeners');
    } else if (currentUser) {
        loginStatus.textContent = `👤 ${currentUser.name}`;
        // This should be where the issue occurs
    }
}

testSyntax();