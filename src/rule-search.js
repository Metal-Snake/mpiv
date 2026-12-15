// Own addition of this fork: the "Search" field of "Custom host rules..." also filters the
// list of wiki rules that "Find rule..." loads (setupRuleInstaller() in setup.js).
//
// Upstream lists only the wiki rules for the current site. setup.js now keeps all of them;
// this file hides the others while the search is empty, so that view stays the same, and
// searches all rules (name and rule text) once something is typed.

import {$new} from './dom.js';
import {hostname} from './vars.js';

/**
 * @param {HTMLSelectElement} select the list of wiki rules, one option per rule
 * @param {Array<[string, mpiv.HostRule]>} rules name and rule of each option, in order
 * @param {HTMLInputElement} search the "Search" field of the host rules
 * @return {HTMLElement} a line that tells how many rules are shown, to put below the list
 */
export function attach(select, rules, search) {
  const options = [...select.options];
  rules.forEach(([name, rule], index) => {
    const option = options[index];
    option.forThisSite = !rule.d || hostname.includes(rule.d);
    option.searchText = `${name}\n${JSON.stringify(rule)}`.toLowerCase();
  });
  const status = $new('div', {style: 'margin-top: .25em'});
  const filter = () => {
    const text = search.value.trim().toLowerCase();
    let shown = 0;
    for (const option of options) {
      option.hidden = text ? !option.searchText.includes(text) : !option.forThisSite;
      shown += !option.hidden;
    }
    // never leave a hidden rule selected: Enter would add it
    const selected = select.selectedOptions[0];
    if (!selected || selected.hidden)
      select.selectedIndex = options.findIndex(option => !option.hidden);
    status.textContent = text
      ? `${shown} of ${options.length} wiki rules match "${search.value.trim()}".`
      : `${shown} of ${options.length} wiki rules can apply to this site. ` +
        'Type in "Search" above to search all of them.';
  };
  search.addEventListener('input', filter);
  filter();
  return status;
}
