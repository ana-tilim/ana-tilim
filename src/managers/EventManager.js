/**
 * Handles the dispatching of events to listeners interested in them. `EventManager` is an
 * abstaction over the DOM's event system to ensure that events are dispatched consistently, so all
 * `EventManager` instances that are constructed with the same `Document` object will be connected.
 * However, for convenience, `EventManager` instances track the event listeners registered through
 * them, and invoking `dispose()` will remove those listeners without touching listeners registered
 * though other `EventManager` instances, even if they're connected to the same `Document`. This
 * makes it easy for you clean up listeners which are no longer needed when an associated object is
 * destroyed.
 *
 * Event type strings are case-sensitive; for consistency, they should be written in
 * [kebab case](https://developer.mozilla.org/en-US/docs/Glossary/Kebab_case).
 */
class EventManager {
  #doc
  #listeners

  /**
   * @param {Document} doc - the `Document` object
   */
  constructor(doc) {
    this.#doc = doc
    this.#listeners = []
  }

  /**
   * Registers an event listener for the specified event type.
   *
   * @param {string} eventType - the type of event to listen for
   * @param {Function} listenerFn - the listener function to invoke when the event is dispatched
   */
  on(eventType, listenerFn) {
    this.#doc.addEventListener(eventType, listenerFn)
    this.#listeners.push({ eventType, listenerFn })
  }

  /**
   * The same as `on()`, but the listener is automatically removed after it is invoked once.
   *
   * @param {string} eventType - the type of event to listen for
   * @param {Function} listenerFn - the listener function to invoke when the event is dispatched
   */
  once(eventType, listenerFn) {
    this.#doc.addEventListener(eventType, listenerFn, { once: true })
    this.#listeners.push({ eventType, listenerFn })
  }

  /**
   * Removes a previously-registered event listener for the specified event type.
   *
   * @param {string} eventType - the type of event to unregister
   * @param {Function} listenerFn - the listener function being removed
   */
  off(eventType, listenerFn) {
    this.#doc.removeEventListener(eventType, listenerFn)
    this.#listeners = this.#listeners.filter(
      listener => listener.eventType !== eventType || listener.listenerFn !== listenerFn
    )
  }

  /**
   * Dispatches a new event. This will cause all listeners registered for that event to fire.
   *
   * @param {string} eventType - the type of event to dispatch
   * @param {*} [detail] - any data to include in the event; this can be any JavaScript value, and
   * will be accessible to listeners under the event's `detail` property
   */
  dispatch(eventType, detail) {
    const options = detail === undefined ? undefined : { detail }
    this.#doc.dispatchEvent(new CustomEvent(eventType, options))
  }

  /**
   * Detaches this `EventManager` instance from its `Document` and removes all event listeners that
   * registered through it, without affecting listeners registered through other `EventManager`
   * instances, even if they were connected to the same `Document`. After invoking `dispose()`,
   * calls to other methods on this instance will throw an `Error`.
   */
  dispose() {
    for (const { eventType, listenerFn } of this.#listeners) {
      this.#doc.removeEventListener(eventType, listenerFn)
    }

    this.#listeners = []
    this.#doc = null
  }
}

export { EventManager }
