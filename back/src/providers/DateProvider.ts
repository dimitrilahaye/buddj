import DateProviderInterface from '../core/ports/providers/DateProvider.js'

export default class DateProvider implements DateProviderInterface {
    getNow(): Date {
        return new Date();
    }
}
