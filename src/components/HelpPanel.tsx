import { Modal } from './Modal'

/** The screen the Help was opened on: its title and where it sits in the menu (null on the Home page or the Main Menu). */
export interface HelpContext {
  title: string
  trail: string[] | null
}

const shortcuts: [string, string][] = [
  ['F1', 'Open this Help'],
  ['Ctrl +  /  Ctrl −', 'Larger or smaller text of the menu (pointer over the menu) or of the page'],
  ['Ctrl 0', 'Text back to 100%'],
  ['Ctrl + mouse wheel', 'The same, over the menu or the page'],
  ['−  100%  +', 'In the top bar: smaller, back to 100%, larger, for the page'],
  ['Page Down  /  Page Up', 'Move the screen down or up by a screenful (not in a multi-line box or a drop-down)'],
  ['Enter', 'In a filter box: run the search (Show / Search) on most screens'],
  ['Esc', 'Close a dialog or a menu'],
]

/** Help: how to find and use the screens, the text sizes, exports and the keyboard, and where the screen shown sits in the menu. */
export function HelpPanel({ context, onClose }: { context: HelpContext; onClose: () => void }) {
  return (
    <Modal title="Help" onClose={onClose} wide>
      <div className="help">
        {context.trail && (
          <section className="help-here" aria-label="This screen">
            <h4>This screen: {context.title}</h4>
            <p>
              Menu: <strong>{context.trail.join(' › ')}</strong>. Set the filters and press <em>Show</em> or <em>Search</em>; click a row of a list to open it
              where the screen allows it. <em>Clear</em>, where shown, empties the filters.
            </p>
          </section>
        )}

        <section>
          <h4>Getting around</h4>
          <ul>
            <li>
              <strong>Enter Main Menu</strong> on the Home page goes back to the screen you used last, or to the Main Menu.
            </li>
            <li>
              The <strong>menu</strong> on the left lists every screen you have the right to use, by the desktop's menus. Click a group to open or close it;{' '}
              <strong>Main Menu</strong> at its top closes them all. The <strong>☰</strong> button hides the menu to give the page more room.
            </li>
            <li>
              <strong>Move a panel with the mouse:</strong> press on an empty part of a page, panel or list (not on a box or button) and drag; it moves with the
              mouse, sideways and up or down, as well as with the scroll bars.
            </li>
            <li>
              <strong>Full screen</strong> (the corners button in the top bar) hides the browser's tabs, address and bookmark bars so the application uses the
              whole screen. Press it again, or Esc, to bring them back.
            </li>
            <li>
              Each screen opens in its own <strong>tab</strong> above the page and keeps what you typed until you close it (✕), so you can move between screens.{' '}
              <strong>Close All Tabs</strong> closes them all. At most 15 stay open; opening one more closes the one used longest ago.
            </li>
            <li>
              <strong>Home</strong> goes back to the Home page. After 10 minutes without using the application it goes back there by itself; your tabs stay
              open.
            </li>
          </ul>
        </section>

        <section>
          <h4>Text size</h4>
          <p>
            The menu and the page each have their own text size. Press <kbd>Ctrl</kbd> <kbd>+</kbd> or <kbd>Ctrl</kbd> <kbd>−</kbd> with the pointer over the
            one to change. A size that is not 100% shows in the top bar (<strong>Page 90%</strong>, <strong>Menu 80%</strong>); click it to go back to 100%.
            When the menu does not fit the window, it is drawn smaller so every group stays in view.
          </p>
        </section>

        <section>
          <h4>Lists, exports and printing</h4>
          <p>
            <strong>Export</strong>, <strong>Export List</strong> and <strong>Print to File</strong> save the list on the screen as an Excel workbook, a PDF (A4
            landscape, to print) or a CSV file. Show the list first; only the rows on the screen are saved.
          </p>
        </section>

        <section>
          <h4>Look</h4>
          <p>
            The <strong>moon / sun</strong> button switches between light and dark; the <strong>palette</strong> button picks the colour of the application.
          </p>
        </section>

        <section>
          <h4>Keyboard</h4>
          <table className="help-keys">
            <tbody>
              {shortcuts.map(([keys, what]) => (
                <tr key={keys}>
                  <th scope="row">{keys}</th>
                  <td>{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h4>Something wrong?</h4>
          <p>
            A message at the top right says what went wrong. If a screen stops working, close its tab and open it again from the menu. When you ask for help,
            give the screen's name, what you entered and the message shown.
          </p>
        </section>
      </div>
    </Modal>
  )
}
